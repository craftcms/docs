---
description: Record your plugin’s actions in Craft’s activity history, and query past events.
---

# Element Activity

Craft records durable _activity events_ for actions that users may need to inspect later, like creating an entry, applying a draft, moving an element, or replacing an asset’s file.
Each event records what happened, who did it, what it affected, and when.
Events about elements appear in the **Activity** timeline on their edit screens.

<!-- more -->

Plugins can record their own events, and query the history Craft and other plugins have recorded.

::: tip
Activity events are application data, stored in the `activityevents` database table—not log messages.
Use Laravel’s [logging](logging.md) features for diagnostic information.
:::

## Event Types

Each kind of activity is described by an _event type_ class that extends `CraftCms\Cms\Activity\ActivityEventType`.
The stored class name identifies the type of event, and its _source_ identifies the plugin that recorded it.

Start with a base class for your plugin’s event types, so they all report the same source:

```php
namespace MyOrg\Campaigns\Activity;

use CraftCms\Cms\Activity\ActivityEventType;
use CraftCms\Cms\Activity\Data\ActivitySource;
use MyOrg\Campaigns\Campaigns;

abstract class CampaignActivityEventType extends ActivityEventType
{
    public static function source(): ActivitySource
    {
        return ActivitySource::fromPlugin(Campaigns::getInstance());
    }
}
```

`ActivitySource::fromPlugin()` uses your plugin’s handle, name, and [translation](translation.md) category.

Then, define a class for each kind of event:

```php
namespace MyOrg\Campaigns\Activity;

use CraftCms\Cms\Activity\Data\ActivityActor;
use CraftCms\Cms\Activity\Models\ActivityEvent;
use CraftCms\Cms\Entry\Elements\Entry;
use CraftCms\Cms\Site\Data\Site;
use CraftCms\Cms\User\Contracts\CraftUser;

use function CraftCms\Cms\t;

class CampaignSent extends CampaignActivityEventType
{
    protected const string LABEL = 'Campaign sent';

    protected const ?string ICON = 'paper-plane';

    public function __construct(
        Entry $subject,
        ?Site $site,
        private readonly string $provider,
        private readonly int $recipientCount,
        CraftUser|ActivityActor|null $actor = null,
    ) {
        parent::__construct(subject: $subject, actor: $actor, site: $site);
    }

    public function data(): array
    {
        return [
            'provider' => $this->provider,
            'recipientCount' => $this->recipientCount,
        ];
    }

    public static function format(ActivityEvent $event): string
    {
        return t('Sent with {provider} to {count} recipients.', [
            'provider' => $event->data['provider'],
            'count' => $event->data['recipientCount'],
        ], category: self::source()->translationCategory);
    }
}
```

- `LABEL` is a short description of the event, translated with the source’s translation category.
- `ICON` is the name of an icon shown beside the event in the timeline.
- `data()` returns event-specific values as an associative array. They must be JSON-encodable.
- `format()` describes a recorded event. It can return a string (treated as plain text), an `Htmlable` (which Craft sanitizes), or `null` to use the translated `LABEL`.

The base constructor also accepts a list of `changes`.
Use `CraftCms\Cms\Activity\Data\ActivityChange` objects when consumers need a consistent “old vs. new” representation:

```php
use CraftCms\Cms\Activity\Data\ActivityChange;

new ActivityChange(label: $field->name, old: 'Draft', new: 'Approved');
```

::: warning
Activity is kept indefinitely unless a project sets a [retention period](../system/gc.md).
Don’t include secrets, access tokens, full request bodies, or other data that shouldn’t remain in an audit history.
:::

### Subjects

An event’s _subject_ is the thing it affected.
Element subjects are normalized to their canonical element (so activity on a draft is attached to the element it was created from), and stored by their UID.

Describe other subjects with a stable type, ID, and label:

```php
use CraftCms\Cms\Activity\Data\ActivitySubject;

$subject = new ActivitySubject(
    type: Campaign::class,
    id: (string) $campaign->id,
    label: $campaign->name,
);
```

The ID must continue to identify the same object after its label changes, so don’t use a translated label, a mutable handle, or an array index.

Craft captures labels for the source, event, actor, subject, and site when the event is recorded, so it remains readable after any of them are deleted, or your plugin is uninstalled.

### Actors

An event’s _actor_ is whoever caused it.
When you don’t provide one, Craft uses the current user for authenticated requests, an anonymous actor for other HTTP requests, and a system actor for console commands and queue jobs.

Pass an `actor` explicitly when the execution context doesn’t identify the person responsible—for example, in a [queue job](queue.md) that a user started.
Event types can accept a `User` element or a `CraftCms\Cms\Activity\Data\ActivityActor`.

## Recording Events

Pass an instance of your event type to the `Activities` facade, once you know the action succeeded:

```php
use CraftCms\Cms\Support\Facades\Activities;
use CraftCms\Cms\Support\Facades\Sites;
use MyOrg\Campaigns\Activity\CampaignSent;

$delivery = $campaignClient->send($entry);

Activities::record(new CampaignSent(
    subject: $entry,
    site: Sites::getSiteById($entry->siteId),
    provider: $delivery->provider,
    recipientCount: $delivery->recipientCount,
    actor: $requestedBy,
));
```

Recording is synchronous, and uses the current [database transaction](migrations.md), so rolling back the action also removes its event.
Don’t create `ActivityEvent` models directly; the facade resolves actors, captures labels, and sets a consistent occurrence time.

## Querying Activity

`Activities::query()` returns an Eloquent builder for `CraftCms\Cms\Activity\Models\ActivityEvent` models, ordered newest-first:

```php
use CraftCms\Cms\Activity\Data\ActivitySubject;
use CraftCms\Cms\Support\Facades\Activities;
use MyOrg\Campaigns\Activity\CampaignSent;

$events = Activities::query()
    ->subject(ActivitySubject::fromElement($entry))
    ->source('campaigns')
    ->eventTypes(CampaignSent::class)
    ->occurredFrom(now()->subMonth())
    ->cursorPaginate(50);

foreach ($events as $event) {
    $label = Activities::format($event);
    $icon = Activities::icon($event);
}
```

The builder supports these scopes:

| Scope | Matches |
| --- | --- |
| `subject(ActivitySubject $subject)` | Events about a single subject. |
| `site(Site\|int $site)` | Events in a site, plus site-neutral events. |
| `eventTypes(string\|array $eventTypes)` | One or more event type class names. |
| `actor(ActivityActor $actor)` | Events caused by a single actor. |
| `source(string $source)` | Events recorded by a source, like `craft` or a plugin handle. |
| `occurredFrom(DateTimeInterface $date)` | Events on or after a date. |
| `occurredUntil(DateTimeInterface $date)` | Events on or before a date. |

Use `Activities::format()` rather than calling an event type’s `format()` method yourself; it handles translation, sanitization, and events whose class no longer exists.
Strings it returns are plain text, so escape them wherever you output them as HTML.

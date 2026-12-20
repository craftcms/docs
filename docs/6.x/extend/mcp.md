---
description: Add tools, resources, and prompts to Craft’s MCP servers, and expose your own element and configuration types to MCP clients.
includesLlmOutput: true
---

# Extending MCP

Plugins and modules can add their own tools, resources, and prompts to Craft’s [MCP servers](../system/mcp.md), make their element and configuration types available to Craft’s built-in tools, and adjust how Craft describes content to MCP clients.
To protect your own APIs with Craft’s OAuth server, see [OAuth](oauth.md).

Craft’s MCP implementation is built on the official [MCP PHP SDK](https://github.com/modelcontextprotocol/php-sdk) (`mcp/sdk`), version 0.10.

## Capabilities

MCP capabilities are public methods on a class, identified by the SDK’s `McpTool`, `McpResource`, `McpResourceTemplate`, and `McpPrompt` attributes.
[Register](registries.md) the class as your service provider boots:

```php
use CraftCms\Cms\Mcp\CapabilityRegistry;
use MyOrg\Reviews\Mcp\ReviewCapabilities;

public function boot(CapabilityRegistry $capabilities): void
{
    $capabilities->register(ReviewCapabilities::class);
}
```

Craft resolves the class from the [container](services.md) for each call, so constructor injection works.
Capability classes should be stateless; `readonly` classes are a good fit.

::: tip
Import the SDK’s attributes and exceptions from the `Mcp\Server\…` namespaces, as the examples on this page do.
The names used by `mcp/sdk` 0.9 (like `Mcp\Capability\Attribute\McpTool` and `Mcp\Exception\ToolCallException`) still work, but are deprecated.

The 0.10 SDK also splits its exceptions into server and client classes.
The aliased `Mcp\Exception\Exception`, `RuntimeException`, `LogicException`, and `InvalidArgumentException` classes only match server errors, so catch `Mcp\Schema\Exception\ExceptionInterface` to handle any SDK error.
:::

### Tools

This tool lists reviews for an entry:

```php
<?php

declare(strict_types=1);

namespace MyOrg\Reviews\Mcp;

use CraftCms\Cms\Entry\Elements\Entry;
use CraftCms\Cms\Mcp\Attributes\RequiresPermission;
use CraftCms\Cms\Mcp\McpActor;
use Illuminate\Support\Facades\Gate;
use Mcp\Schema\ToolAnnotations;
use Mcp\Server\Capability\Attribute\McpTool;
use Mcp\Server\Capability\Attribute\Schema;
use Mcp\Server\Exception\ToolCallException;
use MyOrg\Reviews\Reviews;

readonly class ReviewCapabilities
{
    public function __construct(
        private McpActor $actor,
        private Reviews $reviews,
    ) {}

    /**
     * @param int $entryId ID of the reviewed entry.
     * @param int $limit Maximum number of reviews to return.
     * @return array{count: int, reviews: list<array{id: int, rating: int, body: string}>}
     */
    #[McpTool(
        name: 'reviews_list',
        description: 'Lists reviews for an entry, newest first.',
        annotations: new ToolAnnotations(readOnlyHint: true),
    )]
    #[RequiresPermission('accessReviews')]
    public function list(
        int $entryId,
        #[Schema(minimum: 1, maximum: 100)]
        int $limit = 25,
    ): array {
        $entry = Entry::find()->id($entryId)->status(null)->one();

        if (! $entry || ! Gate::forUser($this->actor->user())->allows('view', $entry)) {
            throw new ToolCallException('Entry not found.');
        }

        $reviews = $this->reviews->forEntry($entry, $limit);

        return [
            'count' => $reviews->count(),
            'reviews' => $reviews->all(),
        ];
    }
}
```

The SDK builds the tool’s schemas from the method signature:

- The **input schema** comes from parameter types, defaults, and `@param` descriptions. Use the `#[Schema]` attribute to add constraints like `minimum`, `format`, or `items`, or to provide a full `definition`. Backed enums become `enum` schemas.
- The **output schema** comes from the `@return` type. Returning an array produces structured content.

Arguments keep their JSON types.
Parameters typed `array` receive arrays at every level, but untyped parameters (and those typed `mixed`, `object`, or `stdClass`) receive JSON objects as `stdClass` instances.
To read raw request details, such as which arguments the client actually sent, add a `Mcp\Server\RequestContext $context` parameter; it is injected, and doesn’t appear in the input schema.

Throw `Mcp\Server\Exception\ToolCallException` for errors the client should see.
Its message is returned as a tool error result.
Resource handlers should throw `Mcp\Server\Exception\ResourceReadException`, instead.

Follow the conventions of Craft’s own tools, where they apply:

- Name tools in `snake_case`, prefixed with your plugin’s [handle](provider.md), like `reviews_list`. Capability names must be globally unique.
- Accept exactly one of `id`, `uid`, or `handle` when looking up a record, and reject ambiguous input.
- Return lists as `['count' => ..., '{items}' => [...]]`.
- Set `readOnlyHint` on tools that only read data, and `destructiveHint` on tools that delete or replace data. Tools without `readOnlyHint: true` require the `mcp:write` scope.
- Report missing and unauthorized records with the same message, so a tool doesn’t reveal records the user can’t view.

### Resources and Prompts

The same registration covers every type of capability:

```php
use Mcp\Schema\Content\PromptMessage;
use Mcp\Schema\Content\TextContent;
use Mcp\Schema\Enum\Role;
use Mcp\Server\Capability\Attribute\McpPrompt;
use Mcp\Server\Capability\Attribute\McpResource;
use Mcp\Server\Capability\Attribute\McpResourceTemplate;

/** @return array{count: int, reviews: list<array<string, mixed>>} */
#[McpResource(
    uri: 'my-reviews://recent',
    name: 'my-reviews-recent',
    title: 'Recent reviews',
    mimeType: 'application/json',
)]
public function recent(): array
{
    // ...
}

/** @return array{review: array<string, mixed>} */
#[McpResourceTemplate(
    uriTemplate: 'my-reviews://reviews/{review}',
    name: 'my-reviews-get',
    title: 'Review',
    mimeType: 'application/json',
)]
public function review(string $review): array
{
    // ...
}

/** @return list<PromptMessage> */
#[McpPrompt(name: 'my-reviews-summarize', title: 'Summarize reviews')]
public function summarize(int $entryId): array
{
    return [
        new PromptMessage(Role::User, new TextContent("Summarize the reviews for entry $entryId using reviews_list.")),
    ];
}
```

Use a plugin-specific URI scheme.
The `craft://` scheme is reserved for Craft.

### Access Control

Capabilities on the authenticated server are available to every user who can connect to it.
Craft provides method attributes (in the `CraftCms\Cms\Mcp\Attributes` namespace) that narrow who can discover and call a capability:

| Attribute | Effect |
| --- | --- |
| `RequiresPermission('…')` | The user must have the given [permission](registries.md#permissions). Repeat the attribute to require multiple permissions. |
| `RequiresAdmin` | The user must be an admin, and the token must have the `mcp:admin` scope. |
| `RequiresAdminChanges` | The user must be an admin, `allowAdminChanges` must be on, and the token must have the `mcp:admin` scope. Use it for tools that write [project config](../system/project-config.md). |
| `RequiresHttp` | The request must arrive over HTTP. Use it for capabilities that return URLs authenticated by the MCP access token, which `stdio` clients don’t have. |
| `PublicMcp` | Makes the capability eligible for approval on the [public server](#public-capabilities). |

These attributes only decide whether a capability is listed.
They don’t check access to individual records, so authorize each element with Laravel’s gate inside the method, as the `reviews_list` example does.

Inject `CraftCms\Cms\Mcp\McpActor` to find out who is making the request:

- `user()` returns the authenticated user, and throws a `ToolCallException` when there is none.
- `hasFullAccess()` tells you whether the access token grants admin-only actions. An admin who authorized a client without full access doesn’t pass their admin-only abilities on to it. Requests without a token (like those from the `stdio` server) always have full access.

To hide a capability from the current user on the authenticated and `stdio` servers, listen to `CraftCms\Cms\Mcp\Events\DiscoveringCapability` and set `$event->allowed` to `false`:

```php
use CraftCms\Cms\Mcp\Events\DiscoveringCapability;
use Illuminate\Support\Facades\Event;
use Mcp\Server\Capability\Registry\ToolReference;

Event::listen(function (DiscoveringCapability $event): void {
    if (
        $event->reference instanceof ToolReference &&
        $event->reference->tool->name === 'reviews_delete' &&
        ! $event->user?->can('deleteReviews')
    ) {
        $event->allowed = false;
    }
});
```

The event only fires for capabilities that have passed Craft’s permission and scope checks.
Capabilities approved for the public server can’t be hidden this way.

### Public Capabilities

Add the `PublicMcp` attribute to offer a capability on the [public server](../system/mcp.md#public-server):

```php
use CraftCms\Cms\Mcp\Attributes\PublicMcp;

/** @return array{averageRating: float|null} */
#[McpTool(
    name: 'reviews_public_rating',
    title: 'Get an entry’s public rating',
    description: 'Returns the average rating for a public entry.',
    annotations: new ToolAnnotations(readOnlyHint: true),
)]
#[PublicMcp]
public function publicRating(int $entryId): array
{
    // ...
}
```

The capability then appears under <Journey path="Settings, MCP, Public" /> in the **Capabilities** section, labeled with its `title` (or its `name`, when it has no title).
It remains unavailable until an administrator approves it.

::: warning
Approving a `PublicMcp` capability doesn’t automatically restrict it to the content approved under <Journey path="Settings, MCP, Public" />.
Public capabilities run without a user (so `McpActor::user()` throws), and must enforce the public content scopes themselves.
:::

Inject `CraftCms\Cms\Mcp\Public\Access` to read the public content scopes:

| Method | Returns |
| --- | --- |
| `ids($scope)`, `models($scope)` | The approved `sites`, `sections`, `nestedEntryFields`, `volumes`, or `userGroups`. |
| `elementTypes()` | Approved element types, other than entries and assets. |
| `elementFlags()` | Whether drafts, revisions, and inactive elements are allowed. |

Whenever possible, compose `CraftCms\Cms\Mcp\Public\ElementQuery` (which backs the `craft_query` tool) rather than writing new public queries.
It already applies every scope.

## Content

### Element Types

Element types are exposed to the `elements_*` tools by _adapters_.
Extend `CraftCms\Cms\Mcp\Elements\BaseElementAdapter` and register it with the adapter registry:

```php
<?php

declare(strict_types=1);

namespace MyOrg\Shop\Mcp;

use CraftCms\Cms\Mcp\Elements\BaseElementAdapter;
use MyOrg\Shop\Elements\Product;

class ProductAdapter extends BaseElementAdapter
{
    public static function handle(): string
    {
        return 'products';
    }

    public static function elementType(): string
    {
        return Product::class;
    }

    protected function createAttributesSchema(): array
    {
        return [
            ...$this->updateAttributesSchema(),
            'required' => ['sku'],
        ];
    }

    protected function updateAttributesSchema(): array
    {
        return [
            'type' => 'object',
            'properties' => [
                'title' => ['type' => 'string', 'description' => 'Product name.'],
                'sku' => ['type' => 'string', 'description' => 'Stock keeping unit.'],
                'price' => ['type' => 'number', 'minimum' => 0, 'description' => 'Price in the store currency.'],
            ],
            'additionalProperties' => false,
        ];
    }

    protected function criteriaProperties(): array
    {
        return [
            'sku' => ['type' => ['string', 'array'], 'description' => 'SKU or SKUs.'],
        ];
    }
}
```

```php
use CraftCms\Cms\Mcp\Elements\ElementAdapterRegistry;
use MyOrg\Shop\Mcp\ProductAdapter;

public function boot(ElementAdapterRegistry $adapters): void
{
    $adapters->register(ProductAdapter::class);
}
```

The handle is the `type` clients pass to the element tools, and must be unique.
`BaseElementAdapter` handles the rest:

- Looking up elements by ID or UID, and listing them (ordered by ID);
- Checking `view`, `save`, and `delete` access through Laravel’s gate, using the element type’s own [authorization](elements.md);
- Populating declared attributes and custom field values, then saving the element the same way the control panel does;
- Restoring, validating, and serializing elements;
- Drafts, when the element type’s `hasDrafts()` method returns `true`;

Without a `createAttributesSchema()` method, `elements_create` reports that the type can’t be created.
Override other methods for type-specific behavior: `fieldSchemaContextSchema()` and `fieldSchemaElement()` select the field layout of a new element, `duplicateModes()` and `duplicate()` add support for duplication, and `notes()` adds guidance to the type’s description.
Implement `CraftCms\Cms\Mcp\Elements\ElementAdapter` directly only if the base class doesn’t fit.

Registered element types also appear under <Journey path="Settings, MCP, Public" /> in the **Content** section.
When an administrator approves one, `craft_query` can query it by its `refHandle()`, using common criteria (`id`, `uid`, `site`, `siteId`, `search`, `status`, `limit`, `offset`, and `orderBy`) and its custom fields.

### Element Serialization

Tools that return elements dispatch `CraftCms\Cms\Mcp\Events\ElementSerializing` before returning them.
Listen to it to add, change, or remove data:

```php
use CraftCms\Cms\Mcp\Events\ElementSerializing;
use MyOrg\Shop\Elements\Product;

Event::listen(function (ElementSerializing $event): void {
    if (! $event->element instanceof Product) {
        return;
    }

    // Don’t reveal internal data to the public server:
    if ($event->public) {
        unset($event->data['costPrice']);

        return;
    }

    $event->data['stock'] = $event->element->getStock();
});
```

`$event->public` is `true` when the public server is serializing the element.
Never add data to public output that unauthenticated clients shouldn’t see.

### Custom Fields

Tools like `elements_create` and `elements_field_schema` describe custom fields with JSON schema.
Craft infers a schema for most field types, but you can supply your own by implementing `CraftCms\Cms\Field\Contracts\InputSchemaFieldInterface`:

```php
use CraftCms\Cms\Field\Contracts\InputSchemaFieldInterface;
use CraftCms\Cms\Field\Field;

class Rating extends Field implements InputSchemaFieldInterface
{
    public function getInputSchema(): array
    {
        return ['type' => 'integer', 'minimum' => 1, 'maximum' => 5];
    }

    // ...
}
```

Return the schema for a non-`null` value.
Craft adds `null` for optional fields, and sets the `title` and `description` from the field’s name and instructions.

### Configuration Types

Plugins can make their own configuration available to the `configuration_*` tools (`configuration_schema`, `configuration_list`, `configuration_get`, `configuration_create`, `configuration_update`, and `configuration_delete`) by registering objects that implement `CraftCms\Cms\Mcp\Configuration\ConfigurationTypeInterface`.
A backed enum can implement it for a set of related types, as `CraftCms\Cms\Mcp\Enums\ConfigurationType` does for Craft’s own:

```php
use CraftCms\Cms\Mcp\Configuration\ConfigurationTypeRegistry;
use MyOrg\Widgets\Mcp\WidgetConfigurationType;

public function boot(ConfigurationTypeRegistry $types): void
{
    $types->register(...WidgetConfigurationType::cases());
}
```

Prefix each type’s `handle()` with your plugin’s handle, like `my-widgets`.

`capability()` returns a class with `list`, `get`, `create`, `update`, and `delete` methods.
Craft calls the method named after the operation, and builds the operation’s input schema from its parameters:

- `lookupParameters()` names the parameters that identify a record. Clients pass exactly one of them in `identifier`. A `currentHandle` parameter is passed as `handle`.
- `scopeParameters()` names parameters that select where records live, such as `storeId`. Clients pass them in `scope` for every operation.
- The remaining parameters of `create` and `update` are the record’s `attributes`, and those of `delete` are its `options`. If the only remaining parameter is `array $attributes`, the method receives the attributes as an array.

`list` returns the records under `itemsKey()` along with their `count`.
`get`, `create`, and `update` return the record under `itemKey()`.

Clients can guard against concurrent changes by passing an `expectedRevision`.
A record’s revision is a hash of `revisionData()`, which must return the record’s complete stored configuration (for project config records, its project config).
When a client sends an expected revision, Craft calls `acquireLock()`, reads the record again, and refuses the change if its revision differs; then it calls `releaseLock()`, even if the check or the change fails.
Project config records should acquire the project config lock in `acquireLock()` and leave it held in `releaseLock()`, because project config releases it when the change is saved.
Records stored elsewhere need a lock that your own services also acquire before saving them.

Before `configuration_delete` deletes a record, it returns the same [deletion blockers](elements.md) the control panel would show, and waits for the client to acknowledge them.
Register your record’s subject type with `CraftCms\Cms\DeletionBlocker\SubjectTypeRegistry`, add blockers with `CraftCms\Cms\DeletionBlocker\BlockerRegistry`, and return the subject’s type and ID from `deletionSubject()` (or `null` if the record has no blockers).

If a record has field layouts, return their element types from `fieldLayoutElementTypes()`, keyed by the attributes that hold them, like `['fieldLayout' => Product::class, 'variantFieldLayout' => Variant::class]`.
`configuration_update` then warns about conditions that still refer to fields removed from those layouts.
The record must include each layout’s ID under its attribute (like `fieldLayout.id`), and `update` must take a parameter for each attribute, using the `CraftCms\Cms\Mcp\Schema\FieldLayoutConfig::Schema` schema.

### Content Model Checks

The `content_model_audit` tool runs checks that audit the content model.
Add your own by implementing `CraftCms\Cms\Mcp\ContentModel\Check`, which requires a static `id()` method and a `run()` method:

```php
<?php

declare(strict_types=1);

namespace MyOrg\Reviews\Mcp;

use CraftCms\Cms\Mcp\ContentModel\Check;
use MyOrg\Reviews\Reviews;

readonly class EntriesWithoutReviews implements Check
{
    public function __construct(
        private Reviews $reviews,
    ) {}

    public static function id(): string
    {
        return 'my-reviews-entries-without-reviews';
    }

    public function run(int $limit): array
    {
        $findings = $this->reviews->unreviewedEntries();

        return [
            'count' => $findings->count(),
            'findings' => $findings->take($limit)->values()->all(),
            'note' => 'Entries in a “Drafts” section are expected to be unreviewed.',
        ];
    }
}
```

`count` is the total number of findings, and `findings` holds at most `$limit` of them.
The optional `note` tells the agent something about the findings, such as how to resolve them.

Then register the check:

```php
use CraftCms\Cms\Mcp\ContentModel\CheckRegistry;
use MyOrg\Reviews\Mcp\EntriesWithoutReviews;

public function boot(CheckRegistry $checks): void
{
    $checks->register(EntriesWithoutReviews::class);
}
```

The check’s ID must be unique.
Clients can pass it to `content_model_audit` to run only that check.

::: tip
Checks can extend `CraftCms\Cms\Mcp\ContentModel\Checks\BaseCheck` instead, and implement a `findings()` method that returns a collection.
`BaseCheck` counts and truncates the findings for you.
:::

Element deletion blockers that implement `CraftCms\Cms\Element\DeletionBlockers\Contracts\ReplaceableDeletionBlockerInterface` can move their references to another element, as the control panel’s **Replace relations** action does.
When a client passes `replaceRelationsWith` to `elements_delete`, Craft calls `getReplacementJobs()` before deleting the element, and dispatches the returned jobs once it’s gone.

## Instructions

Craft sends MCP clients instructions about how to work with the project.
Plugins can add their own guidance by appending strings to the `instructions` array on two events:

- `CraftCms\Cms\Mcp\Events\CollectingAdminInstructions` adds to the full instructions returned by the `info_get` tool.
- `CraftCms\Cms\Mcp\Events\CollectingServerInstructions` adds to the short instructions the authenticated and `stdio` servers send _every_ client when it connects. Don’t assume authenticated users have control panel access.

```php
use CraftCms\Cms\Mcp\Events\CollectingAdminInstructions;

Event::listen(function (CollectingAdminInstructions $event): void {
    $event->instructions[] = 'Use reviews_list before changing a product.';
});
```

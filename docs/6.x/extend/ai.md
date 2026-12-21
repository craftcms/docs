# AI

Craft gives plugins a shared way to reach the AI providers an administrator has [connected](../system/ai.md#connections), and to extend the control panel’s [Ask AI](../system/ai.md#ask-ai) chat.

<!-- more -->

Craft builds on the [Laravel AI SDK](laravel:ai-sdk) (`laravel/ai`): agents, tools, structured output, streaming, attachments, and test fakes all work as that package documents them.
Craft adds _tasks_, which administrators map to a provider and model, or disable.
Plugins don’t need their own API key settings, and shouldn’t choose a provider on the user’s behalf.

## Tasks

A task is a class that extends `CraftCms\Cms\Ai\Task`:

```php
use CraftCms\Cms\Ai\Task;

use function CraftCms\Cms\t;

class WriteMetaDescription extends Task
{
    public static function handle(): string
    {
        return 'seo:metaDescription';
    }

    public static function label(): string
    {
        return t('Write meta descriptions', category: 'seo');
    }

    public static function description(): ?string
    {
        return t('Writes search engine descriptions for entries.', category: 'seo');
    }
}
```

Register it with the `CraftCms\Cms\Ai\AiTasks` [registry](registries.md):

```php
use CraftCms\Cms\Ai\AiTasks;

public function boot(AiTasks $tasks): void
{
    $tasks->register(WriteMetaDescription::class);
}
```

| Method | Description |
| --- | --- |
| `handle()` | Required, and globally unique. Prefix it with your plugin’s handle. |
| `label()` | Required. Shown to administrators. |
| `modality()` | `Modality::Text` by default, or `Image`, `Audio`, `Transcription`, `Embeddings`, `Reranking`, or `Classification`. Determines which default provider applies. |
| `description()` | Shown to administrators. Mention anything the model needs (like vision). |
| `requirements()` | Capabilities the model must have, like `Capability::Vision`. Craft checks them when AI settings are saved, and the task is unavailable without them. |
| `optionalCapabilities()` | Capabilities the task uses when the model has them. Check one with `Ai::supports($handle, $capability)` before relying on it. |

New tasks are enabled, and use their modality’s default provider.

### Running Tasks

Check whether a task is available before you show the feature that uses it:

```php
use CraftCms\Cms\Support\Facades\Ai;

if (! Ai::available('seo:metaDescription')) {
    return;
}
```

Then run `laravel/ai` agents and requests through the task:

```php
$response = Ai::task('seo:metaDescription')
    ->prompt(agent: new MetaDescriptionAgent, prompt: $entry->title);

$stream = Ai::task('chat:reply')->stream(agent: new Assistant, prompt: $message);

$image = Ai::task('blog:heroImage')->generate(request: Image::of('A lighthouse at dusk')->landscape());

Ai::task('seo:metaDescription')
    ->queue(agent: new MetaDescriptionAgent, prompt: $entry->title)
    ->then(fn ($response) => $entry->saveMetaDescription($response->text));
```

Each method resolves the task to a provider and model first, and throws a `CraftCms\Cms\Ai\Exceptions\AiUnavailableException` if it can’t; its `reason` explains why.
Queued jobs resolve the task when they run, so they follow any changes an administrator makes in the meantime.

To use a `laravel/ai` API the task client doesn’t cover, call `Ai::task($handle)->resolve()`, and pass its `provider` and `model` along yourself.
Calls made directly through `laravel/ai`, without a task, don’t follow Craft’s AI settings.

`CraftCms\Cms\Ai\ModelImages` prepares an asset’s image for a prompt (scaled, rasterized if it’s an SVG, and encoded so it can be stored with a conversation):

```php
$image = app(ModelImages::class)->forAsset($asset);

$response = Ai::task('gallery:caption')
    ->prompt(agent: new CaptionAgent, prompt: 'Write a caption for this image', attachments: [$image]);
```

### Image Analysis

Tasks that learn something about an image (like Craft’s own alt text, title, focal point, tagging, and classification tasks) can extend `CraftCms\Cms\Asset\Analysis\ImageAnalysisTask`.
Craft runs them when images are uploaded, replaced, or indexed, and from the **Analyze images** element action.
Image analysis tasks that use the same provider and model share a single request per image: each adds its instructions to the prompt and its properties to the response schema, then applies its part of the response.
See `CraftCms\Cms\Asset\Analysis\Contracts\ImageAnalysisTaskInterface` for the methods to implement.

### Events

Every request a task sends dispatches events, so plugins can track usage or enforce limits:

| Event | When |
| --- | --- |
| `CraftCms\Cms\Ai\Events\TaskRunning` | Before the request is sent. Set `$event->cancel = true` to stop it. |
| `CraftCms\Cms\Ai\Events\TaskCompleted` | After the provider responds (or a stream ends), with its `usage` and `duration`. |
| `CraftCms\Cms\Ai\Events\TaskFailed` | When a request fails. |

```php
use CraftCms\Cms\Ai\Events\TaskRunning;
use Illuminate\Support\Facades\RateLimiter;

Event::listen(function (TaskRunning $event): void {
    $key = "ai:{$event->task::handle()}";

    if (RateLimiter::tooManyAttempts($key, 100)) {
        $event->cancel = true;

        return;
    }

    RateLimiter::increment($key);
});
```

`usage` reports tokens, not cost.

::: tip
Craft has no general “Use AI” permission, so register [permissions](registries.md#permissions) for your own AI features.
:::

## Ask AI

The Ask AI chat runs as the `craft:assistant` task, and can be extended in three ways.

### Tools

The chat is offered the same tools as Craft’s `stdio` [MCP server](../system/mcp.md), so [MCP capabilities](mcp.md#capabilities) your plugin registers are available to it automatically, subject to the same permission checks.

- Name tools in `snake_case`, like `reviews_list`.
- Users must approve each call to a tool that can change something. Mark tools that only read with `readOnlyHint: true` so they run without asking.
- The model chooses tools based on their names, descriptions, and schemas, so describe what each tool returns, and when to use it.

### Context

Users can add items (like an element and some of its fields) to the chat’s _context_, which is sent along with their next message.
Plugins can add their own kinds of items:

- In the browser, add an item with `Assistant.addContext()` from `@craftcms/cp`, or offer one in the message box’s **Add** menu with `Assistant.registerContextSource()`.
- On the server, a _context type_ with the same handle describes those items to the model, and can give it tools that work with them.

```ts
import {Assistant} from '@craftcms/cp';

Assistant.addContext({
  type: 'commerce:order',
  key: `commerce:order:${orderId}`,
  label: `Order #${orderId}`,
  icon: 'cart-shopping',
  data: {orderId},
  reference: () => ({orderId}),
});
```

A context type implements `CraftCms\Cms\Ai\Contracts\AssistantContextTypeInterface`, and is registered with the `CraftCms\Cms\Ai\AssistantContextTypes` registry:

```php
use CraftCms\Cms\Ai\Contracts\AssistantContextTypeInterface;
use CraftCms\Cms\Ai\Data\AssistantContext;
use Illuminate\Http\Request;

readonly class OrderContext implements AssistantContextTypeInterface
{
    public function __construct(private Orders $orders) {}

    public static function handle(): string
    {
        return 'commerce:order';
    }

    public function resolve(Request $request, array $items): ?AssistantContext
    {
        $orders = collect($items)
            ->map(fn (array $item) => $this->orders->find($item['orderId'] ?? null))
            // Items come from the browser, so check each one:
            ->filter(fn ($order) => $order && $request->user()?->can('view', $order));

        if ($orders->isEmpty()) {
            return null;
        }

        return new AssistantContext(
            description: $orders->map(fn ($order) => "- Order #{$order->id}, {$order->status}")->implode("\n"),
            tools: [new RefundOrder($orders->all())],
        );
    }
}
```

The `description` is added to the model’s instructions, and the `tools` (which are `laravel/ai` tools) are only offered while the items are in context.
Tools that change anything should implement `Laravel\Ai\Contracts\Approvable`, so the user approves each call—and should still check permissions, as the model can call them with any arguments.

Items from earlier messages are passed to `resolve()` again with `earlier: true`, using only what their `reference` function returned, so keep references to identifiers.

### Text Expanders

The message box offers suggestions as users type `@` (elements) or `{` (the current element’s fields).
Register another trigger with `Assistant.registerTextExpander()`, providing suggestions from an `options` function or a `source` URL, and a `select` callback that can add the chosen suggestion to the context.

The **Plugins → AI Assistant** section of [Storybook](cp.md#storybook) documents each of these client-side APIs in full.

::: warning
The assistant’s own agent, instructions, built-in tools, and HTTP API are internal, and may change.
To change what the chat can do for everyone, add MCP capabilities; to add something only the chat needs, add a context type.
:::

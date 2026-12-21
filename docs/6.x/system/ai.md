# AI + Agents

Craft’s AI tools are entirely opt-in, and are provider-agnostic.
[Tasks](#tasks) and [connections](#connections) give you control over what a project can do with AI, and what models it communicates with.

<!-- more -->

::: tip
This page describes how Craft can use _AI_.
To learn about how AI can use _Craft_, check out the [MCP](mcp.md) page.
:::

<Block label="Principles">

Our implementation of AI features is guided by three core principles:

1. **Opt-in.** Action is required to enable new features, for each project.
1. **LLM-agnostic.** Use of Craft will never favor a specific provider, and will always work without one.
1. **No profiteering.** We will never use your content, code, or activity to train models.

It’s important to be aware that our policies don’t govern the behavior of your chosen provider(s).
Content that your users share with a model is subject to its usage agreement.

</Block>

::: tip
Plugins can register their own tasks, and extend the Ask AI chat. See [Extending AI](../extend/ai.md).
:::

## Tasks

Tasks define what kinds of things the system can do with the help of AI.

Craft has a number of built-in tasks, which can be supplemented by plugins:

- **AI assistant** — Enables the global “Ask AI” helper, using the site’s [MCP](mcp.md).
- **Generate chat titles** — Automatically label your “Ask AI” conversations. (Chat still functions without this.)
- **Generate alt text** — Pre-fill assets’ `alt` field with a description.
- **Generate titles** — Replace generic asset titles with succinct names. (Craft will always attempt to extract helpful titles from image metadata, without AI.)
- **Detect focal points** — Choose a default focal point when an asset is uploaded.
- **Tag images** — Generate up to 20 keywords that describe the image.
- **Classify images** — Tag an image as a `photo`, `illustration`, `screenshot`, `diagram`, `logo`, `document`, or `pattern`.

::: tip
The full instructions sent with vision tasks are available on each implementation of `CraftCms\Cms\Asset\Analysis\ImageAnalysisTask`.
:::

## Connections

Inference providers are configured in the [Laravel AI SDK](laravel:ai-sdk#configuration)’s `config/ai.php` file.

Visit <Journey path="Settings, Connections" /> to select a default provider and model for each kind of input or output (or _modality_, like text or images) that the registered [tasks](#tasks) use.
You can override the defaults on a per-task basis, to optimize for reliability or cost, or disable individual tasks.
A model left blank uses the provider’s default model.

Craft never falls back to the `default` provider in `config/ai.php`, so the AI features of your Laravel application can have their own defaults, and Craft’s tasks stay off until you choose a provider for them.
Craft doesn’t broker requests, store your keys, or log prompts.

These settings are stored in [project config](project-config.md).
Providers, models, and each task’s **Enabled** setting can be set to [environment variables](../configure.md#control-panel-settings) (like `$AI_TEXT_PROVIDER`), so each environment can use a different provider—or disable a task quickly, when admin changes are disallowed.

When an enabled task can’t run (because neither it nor its modality has a provider, or its provider is missing from `config/ai.php` or has no key), admins see an alert in the control panel, and the settings screen explains why.
Disable the task to dismiss the alert.

::: warning
Changing the provider or model of a task that generates _embeddings_ makes existing embeddings incompatible with new ones.
Plugins that store embeddings should re-index them after a change.
:::

::: tip
Some providers and models may not support all tasks or modalities.
Always verify that your enabled tasks are completed satisfactorily.
:::

## Ask AI

The **Ask AI** chat is available from the control panel’s header bar, and in the details pane of element editor slideouts and Live Preview.
It answers questions about the site’s content and settings, and looks things up with the same tools as the [MCP](mcp.md) server, acting as the current user—so it can only see and change what they can.
It asks the user to approve each change before making it, and changes it makes are recorded in elements’ activity as the AI assistant’s.

Ask AI requires the **AI assistant** task to be enabled (with a model that supports tool calling), and is only shown to users with the **Use the AI assistant** permission.
Conversations belong to the user who started them.

Users can add things to a conversation’s context (like an element and some of its fields) from the message box’s **Add** menu, or by typing `@` to mention elements and `{` to mention the current element’s fields.
When the model supports vision, images being edited are shared with the model, too.

## Guidance + Skills

Site-wide instructions for AI tasks can be added in <Journey path="Utilities, AI Guidance & Skills" />.
Multi-site projects will display a global **All sites** field, then fields for each site.

Users can only edit guidance for sites they have permission to edit.
Each user can also add their own guidance from <Journey path="My Account, AI Assistant" />.
The chat receives the guidance for all sites, the guidance for the site the user is working in, and the user’s own guidance.

This is also where **Skills** can be added for common tasks.
Skills are global; the chat loads one when a request matches its description, or users can choose one by typing `/` in the message box.

Guidance and skills are available to MCP clients, too, via the `guidance_get`, `skills_list`, and `skills_get` tools.

::: danger
Any user with access to the **AI Guidance & Skills** utility can add instructions that are then injected into other users’ sessions.
This can result in an agent calling tools that are otherwise inaccessible to the attacker.
:::

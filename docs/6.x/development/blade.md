---
keywords: twig, template, view, front end
description: Learn about Blade, Laravel’s native template engine.
---

# Blade

[Blade](laravel:blade) is Laravel’s default template language.
It simplifies your project’s views by combining custom [directives](laravel:blade#blade-directives) with native PHP.

<!-- more -->

This page doesn’t describe Blade fundamentals; rather, we’ll cover how it works as an alternative (or supplement) to Craft’s default template language, [Twig](twig.md).

::: warning
Blade templates are trusted code: Laravel compiles them to PHP, and they can call any application service.
Never render Blade templates or strings that users can edit; use [sandboxed Twig](../extend/templates.md#sandboxing) for that.
:::

## Template Discovery

There is no configuration required to render Blade templates: Craft is able to match the appropriate template renderer when loading a view.

You can gradually adopt Blade (or Twig) by replacing templates, one-by-one.
When the application goes to render a template, it generates some candidates based on the view files that exist on-disk.

For example, a request routed to the `news` template will look in `resources/views/` for…

- `news.twig`
- `news.html`
- `news.blade.php`

…and use the first one that exists.
You can change that order with the `templates.defaultExtensions` setting:

```php
use CraftCms\Cms\Config\GeneralConfig;
use CraftCms\Cms\Config\TemplatesConfig;

return GeneralConfig::create()
    ->templates(
        TemplatesConfig::create()
            ->defaultExtensions(['blade.php', 'twig', 'html'])
    );
```

Craft resolves the template before deciding which engine renders it, so [hidden templates](templates.md#hidden-templates), localized site template roots, `index` templates, and plugin template roots all work the same way for Blade.
Blade templates can also be used for [routes](../system/routing.md) and element URIs, and are wrapped in the same [page lifecycle](#page-lifecycle) as Twig templates.

## Rendering

In addition to Laravel’s `view()` helper, Craft has two rendering helpers that resolve templates the same way Craft does when handling a request:

- `template()` — Renders a template or partial.
- `pageTemplate()` — Renders a complete page, and outputs any registered resources in the [page lifecycle](#page-lifecycle) directives.

Both accept a `renderer` argument to force Twig or Blade:

```php
use CraftCms\Cms\View\TemplateEngine;

$html = template('articles/_entry', ['entry' => $entry], renderer: TemplateEngine::Blade);
```

### Page Lifecycle

Page templates should mark where Craft outputs registered [resources](../reference/blade/directives.md#resources):

```blade
<!doctype html>
<html>
    <head>
        <title>{{ $entry->title }}</title>
        @craftHead
    </head>
    <body>
        @craftBeginBody

        <main>{{ $entry->title }}</main>

        @craftEndBody
    </body>
</html>
```

These are equivalent to Twig’s `head()`, `beginBody()`, and `endBody()` functions.

## Features

Blade diverges from Twig in features and ergonomics.

### Variables

Blade templates share the same core [global variables](../reference/twig/global-variables.md) as Twig, like `$currentSite`, `$currentUser`, `$siteUrl`, and `$now`.
Plugins can add their own with the [`TemplateGlobalsResolving` event](../extend/templates.md#globals).

### Directives

Craft introduces a handful of custom directives.

<See path="../reference/blade/directives.md" />

Native Blade directives can be used for Laravel [authorization](laravel:blade#authentication-directives) where they already fit:

```blade
@auth
    ...
@endauth

@can('update', $entry)
    ...
@endcan
```

## Interoperability

Blade can `@include()` any Twig or Blade view that Laravel’s view finder can resolve, because Twig is implemented as a second `Illuminate\Contracts\View\Engine`.
This means that templates provided by Craft, installed plugins, the project, or found in any additional _template roots_ are accessible via `@include()`; there is no dedicated `@craftTemplate()` function.

```blade
@include('_navigation')
@include('articles/_entry', ['entry' => $entry])
@include('my-plugin::tokens.index')
```

Use the `template()` or `pageTemplate()` helper functions from PHP when you need specific behaviors:

- Render control panel templates by passing the `templateMode` argument;
- Wrap a page in lifecycle events and hooks with `pageTemplate()`;
- Restrict discovery to [public templates](templates.md#hidden-templates) by calling `CraftCms\Cms\View\TemplateManager::renderTemplate(..., publicOnly: true)` directly;

Blade’s native `@include`, `@extends`, [components](laravel:blade#components), and [stacks](laravel:blade#stacks) work naturally.
Unlike `template()`, `@include` uses Laravel’s view resolution, so it doesn’t check whether a template is hidden.

Twig can render Laravel Blade views with the `blade()` function:

```twig
{{ blade('my-plugin::tokens.index', { token: token }) }}
{{ blade('my-plugin::nested/screen', { entry: entry }) }}
```

The `blade()` function only resolves and renders Blade templates.
It returns “safe” HTML that Twig will output without escaping.

::: warning
“Safe” doesn’t mean that the contents of a Blade template is inherently immune from XSS.
It is still your responsibility to escape user-provided data wherever it’s used!
Blade _does_ automatically escape anything output using a `{{ }}` statement.
:::

# Blade Directives

Craft provides a number of Blade directives that simplify access to internal APIs.
The lists below are grouped based on the classes they appear in.

## Auth

&rarr; `CraftCms\Cms\Blade\Directives\AuthDirective`

`@craftRequireLogin`
:   Redirects to the login screen if the user is not authenticated.

`@craftRequireGuest`
:   Redirects to the previous URL if the user _is_ authenticated.

`@craftRequireAdmin($requireAdminChanges = true)`
:   Halts the request if the user is not authenticated as an administrator. By default, it also requires that admin changes are allowed in the current environment; pass `false` to skip that check.

`@craftRequirePermission($permission)`
:   Halts the request if the authenticated user does not have the specified capability.

`@craftRequireEdition($edition, $orBetter = true)`
:   Halts the request if the installed Craft edition does not meet the constraint.

## Cache

&rarr; `CraftCms\Cms\Blade\Directives\CacheDirective`

`@craftCache(?string $key = null, bool $global = false, ?string $duration = null, mixed $expiration = null, bool $withResources = true, bool $condition = true, bool $unless = false)`
:   Start collecting cache tags, and wait for a matching `@endCraftCache` directive. Equivalent to Twig’s [`{% cache %}`](../twig/tags.md#cache) tag.

`@craftCacheIf($condition, ...)`
:   Cache the fragment only if `$condition` is truthy. Remaining arguments are the same as `@craftCache`.

`@craftCacheUnless($condition, ...)`
:   Cache the fragment only if `$condition` is _falsy_. Remaining arguments are the same as `@craftCache`.

`@endCraftCache`
:   Stop collecting cache tags, and cache the resulting HTML fragment, if possible.

```blade
@craftCache('entry-'.$entry->id, duration: '+1 hour')
    {{ $entry->title }}
@endCraftCache

@craftCache('navigation', global: true)
    @include('_navigation')
@endCraftCache
```

Keys are scoped to the current site and request path unless `global` is `true`, in which case they are only scoped to the site.
`duration` accepts a relative date string (like `'+1 hour'`), and `expiration` accepts a concrete date.
When `withResources` is `true` (the default), [resources](#resources) registered inside the block are cached along with its output, and registered again when the cache is used.

Like Twig’s `{% cache %}` tag, these directives are ignored for previews and tokenized requests.

## Hooks

&rarr; `CraftCms\Cms\Blade\Directives\HookDirective`

`@craftHook(string $hook)`
:   Invokes a [template hook](../../extend/templates.md#hooks), and outputs any HTML returned by its handlers. Equivalent to Twig’s [`{% hook %}`](../twig/tags.md#hook) tag.

Hook handlers receive the template’s variables by reference.
Any changes they make are copied back into the Blade template’s scope after the hook runs:

```blade
@php($label = 'Original')

@craftHook('my-plugin.label')

{{-- Prints the value set by a hook handler, if any: --}}
{{ $label }}
```

## Namespaces

&rarr; `CraftCms\Cms\Blade\Directives\NamespaceDirective`

`@craftNamespace(?string $namespace, bool $withClasses = false)`
:   Begins capturing output that should be [namespaced](../twig/tags.md#namespace), until a matching `@endCraftNamespace` directive. Pass `true` as the second argument to namespace `class` attributes, as well.

```blade
@craftNamespace('fields')
    <label for="title">Title</label>
    <input id="title" name="title">
@endCraftNamespace
```

The input above would be submitted as `fields[title]`, and its `id` and the label’s `for` attribute would be updated to match.

## Page Lifecycle

&rarr; `CraftCms\Cms\Blade\Directives\PageLifecycleDirective`

`@craftHead`
:   Adds a hook for injecting HTML fragments registered for the `<head>` tag.

`@craftBeginBody`
:   Adds a hook for injecting HTML fragments registered for opening `<body>` tag.

`@craftEndBody`
:   Adds a hook for injecting HTML fragments at the end of the `<body>` tag.

## Pagination

&rarr; `CraftCms\Cms\Blade\Directives\PaginationDirective`

`@craftPaginate($query)`
:   [Paginate](../twig/tags.md#paginate) a query, and assign `$paginate` and `$paginatedItems` variables in the current scope.

```blade
@craftPaginate(\CraftCms\Cms\Entry\Elements\Entry::find()->section('news')->limit(10))

@foreach ($paginatedItems as $entry)
    <article>{{ $entry->title }}</article>
@endforeach

@if ($paginate->nextUrl)
    <a href="{{ $paginate->nextUrl }}">Next</a>
@endif
```

## Resources

&rarr; `CraftCms\Cms\Blade\Directives\ResourceDirective`

The following tags can be used on their own to register an external asset or snippet, or in a pair to register a block of code.
Buffered resources are output in the appropriate [page lifecycle](#page-lifecycle) hook after a page is rendered.

```blade
{{-- Link a stylesheet in `@craftHead`, and a script in `@craftEndBody`: --}}
@craftCss('/assets/css/app.css')
@craftJs('/assets/js/app.js')

{{-- Run a snippet of JavaScript once the DOM is ready: --}}
@craftJs("document.body.classList.remove('no-js')")

{{-- Buffer a block of HTML into `@craftEndBody`: --}}
@craftHtml
    <div id="portal"></div>
@endCraftHtml
```

Craft de-duplicates identical snippets, so you can safely register the same resource multiple times (say, within a loop).

`@craftCss(string $css, array $options = [], ?string $key = null)`
:   Registers a style sheet in the `@craftHead` hook. Values that look like a path or URL to a `.css` file are output as `<link>` tags; anything else is output in a `<style>` tag. `$options` become attributes on the tag.

`@craftJs(string $js, array $options = [], ?string $key = null)`
:   Registers a script. Values that look like a path or URL to a `.js` file are output as `<script src="…">` tags at the end of the body; anything else is executed once the DOM is ready. Set a `position` option to choose another location, using a value from `CraftCms\Cms\View\Enums\Position`.

`@craftHtml(string $html, int|Position $position = Position::BodyEnd, ?string $key = null)`
:   Registers an arbitrary HTML fragment, output at the end of the body by default.

`@craftScript(string $script, int|Position $position = Position::BodyEnd, array $options = [], ?string $key = null)`
:   Registers a `<script>` tag, output at the end of the body by default. `$options` become attributes on the tag.

```blade
@craftScript('{"@context": "https://schema.org"}', \CraftCms\Cms\View\Enums\Position::Head, ['type' => 'application/ld+json'])
```

Each directive can be used alone (passing the resource as its first argument), or paired with a matching `@endCraftCss`, `@endCraftJs`, `@endCraftHtml`, or `@endCraftScript` directive to capture a block.
Captured blocks are registered with the default options and position.

## Response

&rarr; `CraftCms\Cms\Blade\Directives\ResponseDirective`

`@craftRedirect(string $path, int $status = 302, ?string $notice = null, ?string $error = null)`
:   Aborts the request and sends a redirect response to `$path` with the provided `$status`. An optional `$notice` or `$error` can be flashed to the user’s session.

`@craftHeader(string $header)`
:   A single header string, with the key and value separated by a colon (`:`), like `X-Release-Codename: poolparty`.

`@craftExpires(DateTimeInterface|string|int|null $expiration = null, ?string $unit = null)`
:   Shortcut for setting cache-control headers (`Expires: $expiration`, `Pragma: cache`, and `Cache-Control: public`). Passing no arguments is equivalent to `Expires: 0`, `Pragma: no-cache`, and `Cache-Control: no-cache, no-store, must-revalidate`.

`@craftExit(?int $status = null, ?string $message = null)`
:   Sends an “error” response using the project-supplied error template and the passed `$status` and `$message`. If no status is supplied, the current output buffer is flushed to the response, but the application is allowed to exit normally.

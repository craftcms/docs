# Helpers

Most of Craft’s static “helper” classes have moved to the `CraftCms\Cms\Support` namespace.

<!-- more -->

## Functions

A handful of helper functions are defined in `src/helpers.php`, at the top level of the `CraftCms\Cms` namespace.
These are mostly shortcuts for high-traffic features, like [rendering templates](templates.md) (`template()`), [translating strings](translation.md) (`t()`), or generating URLs (`cp_url()`, `site_url()`).

You are not obligated to use these helpers, but they provide a highly stable, public API that we hope will simplify and standardize common tasks.

## Facades

Laravel’s [Facades](laravel:facades#main-content) architecture is a handy way to define your plugin’s public API.
It also brings [dependency injection](laravel:facades#facades-vs-dependency-injection) support to a helper-like interface.

This facade wraps our `Manager` [service](services.md) class:

```php
namespace MyOrg\Activity\Support;

use Illuminate\Support\Facades\Facade;

class Events extends Facade
{
    #[\Override]
    protected static function getFacadeAccessor(): string
    {
        return \MyOrg\Activity\Reporting\Manager::class;
    }
}
```

Facades can then be used as a shortcut, in lieu of reaching for the service container:

```php
use MyOrg\Activity\Support\Events;

Events::track('pageView', ['elementId' => $entry->id]);

// This still works:
app(\MyOrg\Activity\Reporting\Manager::class)->track(
    'pageView',
    ['elementId' => $entry->id],
);
```

Either way, Laravel will make sure `#[Singleton]` service classes are reused.

### Twig

Craft exposes all known facades to Twig, from `CraftCms\Cms\Twig\Extensions\LaravelExtension`:

```twig
You are viewing <code>{{ Request.path() }}</code>.
```

## Sanitizing HTML

The `CraftCms\Cms\Support\Facades\HtmlSanitizers` facade manages named [HTML sanitizers](../compatibility.md#html-purification), built on Symfony’s [HtmlSanitizer](https://symfony.com/doc/current/html_sanitizer.html):

```php
use CraftCms\Cms\Support\Facades\HtmlSanitizers;

// Use the default sanitizer:
$cleanHtml = HtmlSanitizers::sanitize($dirtyHtml);

// Use a named sanitizer:
$cleanHtml = HtmlSanitizers::sanitize($dirtyHtml, 'links-only');
```

Register sanitizers from your service provider’s `boot()` method.
`extend()` accepts an array of [sanitizer settings](https://symfony.com/doc/current/html_sanitizer.html#configuration), an `HtmlSanitizerInterface` instance, or a closure that returns either:

```php
use Symfony\Component\HtmlSanitizer\HtmlSanitizer;

HtmlSanitizers::extend('links-only', fn () => [
    'allow_elements' => [
        'a' => ['href'],
    ],
]);

// Start from Craft’s defaults:
HtmlSanitizers::extend('embedded-content', fn () => new HtmlSanitizer(
    HtmlSanitizers::defaultConfig()
        ->allowElement('iframe')
        ->allowAttribute('src', ['iframe'])
));
```

To change Craft’s default sanitizer, pass a callback to `defaults()`.
It receives the default `HtmlSanitizerConfig`, and must return one:

```php
use Symfony\Component\HtmlSanitizer\HtmlSanitizerConfig;

HtmlSanitizers::defaults(fn (HtmlSanitizerConfig $config) => $config
    ->allowAttribute('class', ['p', 'span'])
);
```

`config()` returns a fresh copy of a sanitizer’s config, so you can build on whichever sanitizer a user selected (for example, to allow markup your field type generates):

```php
$config = HtmlSanitizers::config($this->sanitizer);

if ($config !== null) {
    $sanitizer = new HtmlSanitizer($config->allowElement('mark'));
}
```

It returns `null` for sanitizers that were registered as `HtmlSanitizerInterface` instances, which can only be used as-is.

Sanitizers are created when they’re first used, then reused.
Register sanitizers and `defaults()` callbacks before then; changes made afterward won’t take effect unless you call `HtmlSanitizers::forgetDrivers()`.

## Markdown

The `CraftCms\Cms\Support\Facades\Markdown` facade converts Markdown to HTML using [CommonMark](https://commonmark.thephpleague.com/):

```php
use CraftCms\Cms\Support\Facades\Markdown;

$html = Markdown::parse($text);
$gfmHtml = Markdown::parse($text, 'gfm');

// Only inline elements, without wrapping `<p>` tags:
$inlineHtml = Markdown::parseParagraph($text);
```

Both methods accept a _flavor_ as their second argument, using the same names as the [`markdown` filter](../reference/twig/filters.md#markdown-or-md), and default to `original`.
Unsafe link targets (like `javascript:` URLs) are omitted unless you pass `allowUnsafeLinks: true`.

For full control, pass a `CraftCms\Cms\Markdown\MarkdownOptions` object to `Markdown::convert()`:

```php
use CraftCms\Cms\Markdown\MarkdownOptions;

$html = Markdown::convert($text, new MarkdownOptions(
    flavor: 'gfm',
    inlineOnly: false,
    allowUnsafeLinks: false,
    indentedCode: false,
));
```

Set `indentedCode` to `false` when indentation is used to format HTML, rather than to start code blocks.

### Custom Flavors

Register a flavor with `Markdown::extend()`.
Each flavor is a callable that receives `MarkdownOptions` and returns a `League\CommonMark\MarkdownConverter`.
Craft’s own flavor classes (`CommonMarkFlavor`, `GfmFlavor`, and `ExtraFlavor`, in the `CraftCms\Cms\Markdown\Flavors` namespace) are invokable, so you can reuse them with different settings:

```php
use CraftCms\Cms\Markdown\Flavors\GfmFlavor;

Markdown::extend('gfm-softbreaks', new GfmFlavor("<br>\n"));
```

To build a flavor from scratch, extend `CraftCms\Cms\Markdown\Flavors\Flavor`, and use its `environment()` method to create a CommonMark environment with Craft’s base configuration:

```php
namespace MyOrg\MyPlugin\Markdown;

use CraftCms\Cms\Markdown\Flavors\Flavor;
use CraftCms\Cms\Markdown\MarkdownOptions;
use League\CommonMark\Extension\CommonMark\CommonMarkCoreExtension;
use League\CommonMark\MarkdownConverter;

class CustomFlavor extends Flavor
{
    public function __invoke(MarkdownOptions $options): MarkdownConverter
    {
        $environment = $this->environment($options, "\n");
        $environment->addExtension(new CommonMarkCoreExtension());

        return new MarkdownConverter($environment);
    }
}
```

Custom flavors are responsible for honoring options like `indentedCode`.
Registered flavors are also available to the `markdown` Twig filter.

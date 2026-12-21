---
description: Generate asset transforms with an external service by providing a transform driver.
---

# Transform Drivers

Plugins can generate [asset transforms](../development/image-transforms.md) with an external service (like imgix or Cloudflare Images) by providing a _transform driver_.
Projects then define one or more [transformers](../development/image-transforms.md#asset-transformers) that use the driver, and choose them per volume.

<!-- more -->

## Writing a Driver

Drivers implement `CraftCms\Cms\Asset\Contracts\AssetTransformDriver`, which has two methods:

- `definition()` returns an `AssetTransformDriverDefinition` that declares any [parameters](#parameters) the driver supports, in addition to Craft’s core transform parameters.
- `transform()` receives an `AssetTransformRequest`, and returns an `AssetTransformResult`.

```php
<?php

declare(strict_types=1);

namespace MyOrg\RemoteImages;

use CraftCms\Cms\Asset\Contracts\AssetTransformDriver;
use CraftCms\Cms\Asset\Data\AssetTransformDriverDefinition;
use CraftCms\Cms\Asset\Data\AssetTransformRequest;
use CraftCms\Cms\Asset\Data\AssetTransformResult;
use CraftCms\Cms\Asset\Exceptions\AssetTransformFailedException;
use CraftCms\Cms\Support\File;
use CraftCms\Cms\Ui\Controls\Number;
use CraftCms\Cms\Ui\Nodes\Field;

use function CraftCms\Cms\t;

class RemoteImageDriver implements AssetTransformDriver
{
    public function __construct(
        private readonly ?string $endpoint,
    ) {}

    public function definition(): AssetTransformDriverDefinition
    {
        return new AssetTransformDriverDefinition(
            parameterRules: [
                'devicePixelRatio' => ['numeric', 'between:1,4'],
            ],
            parameterFields: [
                'devicePixelRatio' => Field::make(
                    t('Device Pixel Ratio', category: 'remote-images'),
                    Number::make('devicePixelRatio')->min(1)->max(4),
                ),
            ],
        );
    }

    public function transform(AssetTransformRequest $request): AssetTransformResult
    {
        $sourceUrl = $request->asset->getUrl();

        if (! $this->endpoint || $sourceUrl === null) {
            throw new AssetTransformFailedException('The remote image request could not be created.');
        }

        $format = $request->parameters['format'] ?? $request->asset->getExtension();
        $query = http_build_query(['source' => $sourceUrl, ...$request->parameters]);

        return new AssetTransformResult(
            url: rtrim($this->endpoint, '/').'/render?'.$query,
            mimeType: File::getMimeTypeByExtension("transform.{$format}") ?? 'application/octet-stream',
        );
    }
}
```

This example relies on the source asset having a public URL.
A project’s default transformer applies to volumes _without_ public URLs, too (including the temporary uploads volume), so drivers that can’t serve them should upload the source file, sign the request, or hand the request off to the `craft` transformer:

```php
use CraftCms\Cms\Asset\AssetTransformers;

if (! $request->asset->getVolume()->sourceHasUrls()) {
    return app(AssetTransformers::class)->transformer('craft')->transform($request);
}
```

### Requests and Results

An `AssetTransformRequest` has…

- `asset` — The source asset.
- `transformer` — The transformer that is handling the request. Its `name` is the one it was given in the project’s `assets` setting.
- `parameters` — The validated transform parameters, sorted by name.
- `immediately` — `true` when the caller wants the transform generated before its URL is returned (as within `AssetTransformers::withImmediateTransforms()`, or with GraphQL’s `immediately: true` argument), `false` when it explicitly doesn’t, and `null` when it has no preference. Drivers that generate transforms when their URL is first requested can honor it, and others can ignore it.

An `AssetTransformResult` requires a `url` and a `mimeType`, and can also describe the output’s `filename`, `width`, `height`, and `size`.
Describe the _transformed_ file, not the source asset; GraphQL’s transformed `url`, `mimeType`, `width`, and `height` fields are read from the result.

### Parameters

Craft validates its core transform parameters (`width`, `height`, `mode`, `position`, `format`, `quality`, `interlace`, `fill`, and `upscale`) before calling your driver.
The driver’s definition can declare more:

- `parameterRules` maps parameter names to Laravel [validation rules](laravel:validation#available-validation-rules). Declaring a core parameter replaces its core rules for this driver—say, to let `quality` also accept a preset like `high`.
- `parameterFields` maps declared parameter names to a [UI](forms.md) `Field`, shown when editing a named transform in the control panel. Each control’s name must match the parameter name. Fields are optional; omit them for parameters that are only set from templates or PHP.

Values saved via these fields are stored under the transformer’s name, so every volume that uses the transformer shares them.
Undeclared parameters are passed through to the driver unchanged, so validate any others your driver uses.
GraphQL’s `@transform` directive only accepts core parameters.

## Settings

A driver’s settings (including credentials) are the config of each transformer that uses it.
Craft passes them through unchanged, so validate them in your driver.

## Registering a Driver

Register the driver from a service provider, using a closure that receives the container and the transformer’s config (including its `driver` key):

```php
use CraftCms\Cms\Asset\AssetTransformers;
use Illuminate\Contracts\Container\Container;
use MyOrg\RemoteImages\RemoteImageDriver;

public function boot(AssetTransformers $transformers): void
{
    $transformers->extend(
        'remote-images',
        fn (Container $container, array $config) => new RemoteImageDriver($config['endpoint'] ?? null),
    );
}
```

Craft builds one driver instance per transformer and reuses it, so don’t store request state on it.
`craft` is a reserved driver name.

Registering a driver doesn’t make it available to volumes: projects must define a transformer that uses it.
Like a filesystem adapter package that documents the disk to add to `config/filesystems.php`, document the `addTransformer()` call that users should add to their config:

```php
use CraftCms\Cms\Config\AssetsConfig;
use CraftCms\Cms\Config\GeneralConfig;

return GeneralConfig::create()
    ->assets(
        AssetsConfig::create()
            ->addTransformer('remote-images', [
                'driver' => 'remote-images',
                'endpoint' => env('REMOTE_IMAGES_ENDPOINT'),
                'key' => env('REMOTE_IMAGES_KEY'),
            ])
    );
```

Once it’s defined, users can select `remote-images` in a volume’s **Asset Transformer** setting, or make it the `defaultTransformer`.
Don’t modify the project’s config from your plugin.

## Preloading

If the service can prepare transforms in batches, implement `CraftCms\Cms\Asset\Contracts\PreloadsAssetTransforms`:

```php
use CraftCms\Cms\Asset\Contracts\PreloadsAssetTransforms;

class RemoteImageDriver implements AssetTransformDriver, PreloadsAssetTransforms
{
    public function preloadAssetTransforms(array $requests): void
    {
        $this->client->preload($requests);
    }

    // ...
}
```

Asset queries that [eager-load transforms](../development/image-transforms.md) with `withTransforms()` call it once per transformer, with requests for assets from one or more volumes.
Preloading is only a hint; the driver doesn’t have to generate anything.

## Invalidation

Craft dispatches `CraftCms\Cms\Image\Events\AssetTransformsInvalidating` when an asset’s transforms are out of date (like after its file is replaced).
Drivers that keep their own index or cache should listen for it.

Settings live in config files, so no event is dispatched when they change.
If your results depend on settings, include them in your cache keys.

## Failures

- Throw `CraftCms\Cms\Shared\Exceptions\NotSupportedException` if the driver can’t handle the source asset’s file type. The control panel shows a file icon instead of a thumbnail.
- Throw `CraftCms\Cms\Asset\Exceptions\AssetTransformFailedException` if a supported transform fails.
- Let unexpected exceptions propagate.

# Element Types

::: warning
This page is under development!
:::

Custom element type APIs have changed a bit in Craft 6.x, but retain basically the same functionality.

<!-- more -->

If you already have [Eloquent](laravel:eloquent) models that you want to manage in the control panel, consider [Eloquent elements](eloquent-elements.md), which derive an element type from a model with very little code.

## Edit Screens

…

### Field Layouts

The form presented to a user is determined primarily by the element’s `getFieldLayout()` method.
You can resolve the field layout in whatever way you want—by default, Craft checks the element’s `fieldLayoutId` attribute, and attempts to load it from the database.
This makes it possible to track multiple field layout definitions in project config, and synchronize them to a stable database representation.

If you only need one field layout, you can look it up by `type`:

```php
use CraftCms\Cms\Field\Fields;

public function getFieldLayout(): ?FieldLayout
{
    return app(Fields::class)->getLayoutByType(self::class);
}
```

In this case, you must provide some way for an administrator to create and update the field layout.

&rarr; 5.x includes instructions for this; the process is the same, but APIs have been relocated.
Controller &rarr; Assemble from POST &rarr; Save to PC; handle PC events on the other side.

## Indexes

…

## Queries

…

## Conditions

Craft uses _conditions_ throughout the control panel, in two main ways:

- **Matching** — Define requirements that a single element is tested against, like field layout elements or tabs.
- **Queries** — Build set of criteria that affect an element query, like filters applied to an element index.

Both systems involve a root condition, specific to an element type, inheriting from `CraftCms\Cms\Element\Conditions\ElementCondition`.
Its main responsibility is to provide a list of relevant _rules_:

```php
class ProductCondition extends ElementCondition
{
    #[Override]
    protected function selectableConditionRules(): array
    {
        return array_merge(parent::selectableConditionRules(), [
            PriceConditionRule::class,
            VendorConditionRule::class,
            // ...
        ]);
    }
}
```

Within a condition, zero or more [rules](#rules) establish the actual criteria.

::: tip
An empty set is typically treated as permissive rather than exclusive.
Take the **Visibility Conditions** on field layout elements, for example: Craft assumes the field will be visible in all circumstances, until at least one rule is added.
:::

### Rules

A single class can implement interfaces to support both use cases:

```php
use CraftCms\Cms\Condition\BaseConditionRule;
use CraftCms\Cms\Element\Conditions\Contracts\ElementConditionRuleInterface;
use CraftCms\Cms\Element\Conditions\Contracts\ElementQueryConditionRuleInterface;

class DistanceConditionRule extends BaseConditionRule implements ElementConditionRuleInterface, ElementQueryConditionRuleInterface
{
    public float $lat;
    public float $lng;
    public float $radius;
    public RadiusUnit $radiusUnit = RadiusUnit::Kilometers;

    public function getLabel(): string
    {
        return t('Within distance', category: 'my-plugin');
    }

    public function modifyQuery(Builder $query, ElementQueryInterface $elementQuery): void
    {
        // ...
    }

    public function matchElement(ElementInterface $element): bool
    {
        // ...
    }
}
```

We provide a number of starting points for common value types, like `CraftCms\Cms\Condition\BaseTextConditionRule`, `BaseDateRangeConditionRule`, or `BaseElementSelectConditionRule`.
Each comes with a default set of appropriate operators that are exposed in the rule’s UI, like “starts with,” “contains,” or “between.”

## Actions

…

### Index/Bulk Actions

&rarr; Actions for element index pages that can operate on one or more elements of this type.

### Action Menus

Element action <Icon kind="ellipses" /> menus (in editors, indexes, chips, and cards) are described in PHP, and run in the browser without any JavaScript of your own.
Override `safeActionMenuItems()` or `destructiveActionMenuItems()` on your element class; destructive items are styled as such, and placed at the bottom of the menu:

```php
protected function safeActionMenuItems(): array
{
    return [
        ...parent::safeActionMenuItems(),
        [
            'icon' => 'clipboard',
            'label' => t('Copy SKU', category: 'my-plugin'),
            'action' => [
                'type' => 'clipboard',
                'value' => $this->sku,
            ],
            'feedback' => [
                'success' => ['message' => t('Copied!', category: 'my-plugin')],
            ],
        ],
    ];
}

protected function destructiveActionMenuItems(): array
{
    return [
        ...parent::destructiveActionMenuItems(),
        [
            'icon' => 'ban',
            'label' => t('Discontinue', category: 'my-plugin'),
            'action' => [
                'type' => 'http',
                'method' => 'POST',
                'url' => action([ProductsController::class, 'discontinue'], ['id' => $this->id]),
                'confirm' => t('Are you sure you want to discontinue this product?', category: 'my-plugin'),
            ],
            'feedback' => [
                'success' => ['message' => t('Discontinued', category: 'my-plugin')],
                'error' => ['message' => t('Couldn’t discontinue the product.', category: 'my-plugin')],
            ],
        ],
    ];
}
```

Each item has a `label`, and an optional `icon`, `disabled` state, and `variant`.
Items with a `url` are links; others run an `action`, which can be one of:

| Type | Properties | Behavior |
| --- | --- | --- |
| `clipboard` | `value` | Copies text to the clipboard. |
| `http` | `url`, `method`, `body`, `confirm` | Sends a request (`GET`, `POST`, `PATCH`, or `DELETE`). The item shows a spinner while it’s in flight. |
| `download` | `url`, `filename` | Downloads a file. |
| `event` | `name`, `detail`, `confirm` | Dispatches a `CustomEvent` on `window`. |

`feedback` messages temporarily replace the item’s label when an action succeeds or fails.
`confirm` displays a confirmation dialog before the action runs.

The `event` action is the escape hatch for anything else: dispatch an event named after your plugin, and listen for it from your [control panel bundle](cp.md#loading-scripts):

```js
window.addEventListener('my-plugin:open-editor', (event) => {
  MyPlugin.openEditor(event.detail.elementId);
});
```

To add items to _other_ element types’ menus, listen for the `CraftCms\Cms\Element\Events\ElementActionMenuItemsResolving` event, and append to its `items` array.

### Editor Buttons

Buttons in the element editor’s footer (apart from its save controls) come from `defineAdditionalButtonDescriptors()`.
Each descriptor takes a `behavior` (like `link`, `download`, or `slideout`), plus an optional `icon` and `variant`:

```php
protected function defineAdditionalButtonDescriptors(): array
{
    return [[
        'label' => t('View report', category: 'my-plugin'),
        'icon' => 'chart-line',
        'behavior' => ['type' => 'link', 'href' => $this->getReportUrl(), 'newTab' => true],
    ]];
}
```

Plugins can add buttons to other element types’ editors via the `CraftCms\Cms\Element\Events\ElementAdditionalButtonDescriptorsResolving` event.
With the [adapter](adapter.md) installed, Craft 5’s `getAdditionalButtons()` and `EVENT_DEFINE_ADDITIONAL_BUTTONS` HTML is rendered in the same place.

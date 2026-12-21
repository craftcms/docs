# Field Types

Fields are wholly a Craft concept, and therefore isolated from many of the internal changes.
The most significant differences are apt to be in how you register field types and field layout elements, and those classes’ validation rules.

<!-- more -->

## Registration

Add your field type classes to `Plugin::$fieldTypes` and they will be registered automatically.
Outside a plugin, use the `CraftCms\Cms\Field\FieldTypes` registry:

```php
use CraftCms\Cms\Field\FieldTypes;

public function boot(FieldTypes $fieldTypesRegistry): void
{
    $fieldTypesRegistry->register(PatternField::class);
}
```

Field layout elements must be registered via the `CraftCms\Cms\FieldLayout\Events\FieldLayoutUIElementsResolving` event, as there is no corresponding plugin property.
New field types do not typically need a dedicated field layout element—Craft automatically wraps every custom field instance in a `CraftCms\Cms\FieldLayout\LayoutElements\CustomField`.

## Rules

Depending on complexity, field types can define two sets of validation rules:

- `getRules()` — The field’s own settings, set by a developer and stored in project config.
- `getElementRules()` — Rules for the content stored by each instance of the field on an element, which get merged into the elements’ rules at runtime.

::: tip
The adapter takes care of wrapping Yii validation rules from the corresponding legacy `defineRules()` and `getElementValidationRules()` methods.
:::

<See path="validation.md" />

## Settings

Field settings are defined with the new [UI builder](forms.md).

Implement a `settingsUi()` method, and return a `CraftCms\Cms\Ui\Ui` fragment:

```php
use CraftCms\Cms\Ui\Controls\Text;
use CraftCms\Cms\Ui\Ui;
use CraftCms\Cms\Ui\UiContext;
use CraftCms\Cms\Ui\Nodes\Field;

use function CraftCms\Cms\t;

public function settingsUi(UiContext $context = new UiContext): ?Ui
{
    return Ui::make([
        Field::make(t('Validation pattern'))
            ->instructions(t('The regular expression that the field’s value must match.', category: 'my-plugin'))
            ->control(Text::make('expression')->value($this->expression)),
    ]);
}
```

Every time Craft calls `settingsUi()`, the field class is hydrated with the current input (valid or not).
Complex field settings can be hidden until they are relevant, using normal control flow:

```php
$validationStringColumns = [
    'value' => [
        'heading' => t('Value', category: 'my-plugin'),
        'type' => 'singleline',
    ],
];

$form = Ui::make([
    Field::make(t('Required strings'), Table::make('requiredSubstrings')
        ->columns($validationStringColumns)
        ->allowAdd()
        ->allowDelete()
        ->allowReorder())
        ->instructions(t('One or more strings that must be present in the value.', category: 'my-plugin')),
    Field::make(t('Forbidden strings'), Table::make('forbiddenSubstrings')
        ->columns($validationStringColumns)
        ->allowAdd()
        ->allowDelete()
        ->allowReorder())
        ->instructions(t('One or more strings that are not allowed to be present in the value.', category: 'my-plugin')),
]);

// Allow direct control using regular expressions if the developer has not added any required/forbidden strings:
if (empty($this->requiredSubstrings) && empty($this->forbiddenSubstrings)) {
    $form->add(
        Field::make(t('Validation pattern'), Text::make('expression')->value($this->expression))
            ->instructions(t('The regular expression that the field’s value must match.', category: 'my-plugin')),
    );
}

return $form;
```

::: tip
The [adapter](adapter.md) automatically injects HTML from your existing `getSettingsHtml()` method into a shim so they remain compatible with the UI builder.
:::

## Input

Element forms also use the new [UI builder](forms.md), but you are only responsible for the [control](forms.md#controls) part of the field.
Craft wraps the `CraftCms\Cms\Ui\Contracts\Control` instance returned from your `uiControl()` method in a complete field, using its configured label, instructions, and so on:

```php
public function uiControl(FieldContext $context): Control
{
    return Choice::make($context->path)
        ->options([
            ['label' => t('Win'), 'value' => 'win', 'icon' => 'award'],
            ['label' => t('Loss'), 'value' => 'loss', 'icon' => 'face-frown'],
        ])
        ->multiple(static::$multi)
        ->value($this->encodeValue($context->value));
}
```

Like [settings](#settings), your input is rebuilt by the back-end whenever its value changes.
This means you can react to the current value (`$context->value`) and conditionally expose additional controls, instructions, or settings without registering any JavaScript.

::: warning
Inline editing is still handled with plain HTML output, so your fields’ `inputHtml()` remains relevant.
This may change during the alpha.
:::

## Query Handling

In most cases, Craft can figure out how to translate query conditions based on your field’s `dbType()` return value.
Fields that store non-scalar values, select data from a separate table, or  may require intervention, using `modifyQuery()`.
This replaces `queryCondition()` in earlier versions of Craft, and requires a signature update.
You now operate directly on the query object, rather than returning an array of conditions:

```php
public static function modifyQuery(
    Builder $query,
    array $instances,
    mixed $value,
    ElementQueryInterface $elementQuery
): void
{
    // Normalize the incoming `$value` so it can be applied as params on the query:
    if (! is_array($value)) {
        $value = [
            'amount' => $value,
        ];
    }

    if (! isset($value['currency'])) {
        $value['currency'] = $this->defaultCurrency;
    }

    // Build each param using the nested keys:
    $query->whereNumericParam(static::valueSql($instances, 'amount'), $value['amount']);
    $query->whereParam(static::valueSql($instances, 'currency'), $value['currency']);
}
```

You can return early or `throw` to reject invalid values and skip the param altogether.
Note that Craft quietly swallows these exceptions, so it can be helpful for developers to log a message about the improper use.

::: tip
Craft adds a number of methods to Laravel’s query builder (like `whereParam()`, in the example), in `CraftCms\Cms\Database\DatabaseServiceProvider`, which correspond with the old `Db::parseParam()` helper methods.
:::

## Table Cell Types

Plugins can add column types to [Table fields](../reference/field-types/table.md) by extending `CraftCms\Cms\Field\TableCells\TableCell` (or one of the built-in cell types in that namespace, when its value handling fits).
Cell types are [configurable components](forms.md#components), so public properties become settings, `settingsUi()` provides their editing controls in the column’s **Configure** slideout, and `getRules()` validates them:

```php
namespace MyOrg\Inventory\TableCells;

use CraftCms\Cms\Field\TableCells\Number;
use CraftCms\Cms\Field\TableCells\TableCellContext;
use CraftCms\Cms\Ui\Controls\Control;
use CraftCms\Cms\Ui\Controls\Number as NumberControl;
use CraftCms\Cms\Ui\Nodes\Field;
use CraftCms\Cms\Ui\Ui;
use CraftCms\Cms\Ui\UiContext;
use GraphQL\Type\Definition\Type;

use function CraftCms\Cms\t;

class Quantity extends Number
{
    public int $minimum = 0;

    public static function displayName(): string
    {
        return t('Quantity', category: 'inventory');
    }

    protected function createControl(TableCellContext $context): Control
    {
        return NumberControl::make($context->path)
            ->min($this->minimum)
            ->step(1);
    }

    public function settingsUi(UiContext $context = new UiContext): ?Ui
    {
        return Ui::make([
            Field::make(
                t('Minimum quantity', category: 'inventory'),
                NumberControl::make('minimum')->min(0)->step(1)->value($this->minimum),
            ),
        ]);
    }

    public function getRules(): array
    {
        return ['minimum' => ['integer', 'min:0']];
    }

    public function getValueRules(): array
    {
        return ['nullable', 'integer', "min:{$this->minimum}"];
    }

    public function gqlType(): Type
    {
        return Type::int();
    }
}
```

`createControl()` returns the cell’s editing [control](forms.md#controls), at the path provided by the context.
Craft sets the control’s value for you.

Register the cell type with the `CraftCms\Cms\Field\TableCellTypes` [registry](registries.md):

```php
use CraftCms\Cms\Field\TableCellTypes;
use MyOrg\Inventory\TableCells\Quantity;

public function boot(TableCellTypes $cellTypes): void
{
    $cellTypes->register(Quantity::class);
}
```

Plugin cell types are stored in each column’s config by their class name, so keep the class name stable (or migrate existing fields’ settings when you rename it).

Cell types control their values with these methods:

| Method | Purpose |
| --- | --- |
| `normalizeValue($value, $fromRequest)` | Converts stored or submitted data into the value templates receive. |
| `serializeValue($value, $forDb)` | Converts the value back to something JSON-encodable (an array, boolean, number, string, or `null`). |
| `controlValue($context)` | Adapts the normalized value for the control. Defaults to `serializeValue()`. |
| `getValueRules()` | Laravel validation rules for the _serialized_ value. |
| `searchKeywords($value)` | Text added to the element’s search keywords. |
| `gqlType()` / `gqlInputType()` | GraphQL types for queries and mutations. Both default to `String`. |

Cell types that refer to elements implement `CraftCms\Cms\Field\Contracts\ElementAwareTableCellInterface`, so the Table field can localize their values and track their references.
To add a relational column for another element type, extend `CraftCms\Cms\Field\TableCells\BaseRelationCell`, and return its relation field type from `fieldType()`.

::: tip
The same `CraftCms\Cms\Ui\Controls\Table` control that Table fields use is available for your own [settings UIs](forms.md).
Its columns accept controls directly, and your settings model is responsible for normalizing and validating the data:

```php
Field::make(t('Quantities', category: 'inventory'), Table::make('quantities')
    ->columns([
        'quantity' => [
            'heading' => t('Quantity', category: 'inventory'),
            'control' => NumberControl::make('quantity')->min(0)->step(1),
        ],
    ])
    ->defaultValues(['quantity' => 0])
    ->allowAdd()
    ->allowDelete()
    ->allowReorder());
```
:::

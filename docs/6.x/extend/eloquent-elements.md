# Eloquent Elements

Eloquent elements let an application (or plugin) manage its own [Eloquent](laravel:eloquent) models in the control panel, as elements.

<!-- more -->

A `Customer` model gets an element index with search, sorting, columns, and cards; an element editor; a nav item; permissions; custom fields; relations; GraphQL queries; and Twig element queries.
Neither the model nor its table changes: Craft keeps track of which row each element represents in its own table, and keeps them in sync, in both directions.

## Getting Started

Create an element class that names its model:

```php
namespace App\Elements;

use App\Models\Customer as CustomerModel;
use CraftCms\Cms\Element\Eloquent\EloquentElement;

/**
 * @extends EloquentElement<CustomerModel>
 */
class Customer extends EloquentElement
{
    public static function modelClass(): string
    {
        return CustomerModel::class;
    }
}
```

…and register it from a service provider’s `boot()` method:

```php
use App\Elements\Customer;
use CraftCms\Cms\Element\Eloquent\EloquentElements;

public function boot(EloquentElements $eloquentElements): void
{
    $eloquentElements->register(Customer::class);
}
```

Plugins can list the class in their `$elementTypes` property, instead.

Registering an Eloquent element type…

- registers it as an element type;
- starts syncing it with its model;
- adds its control panel routes and a nav item under **Content**;
- registers its [permissions](#permissions);
- adds a `craft.customers()` element query to Twig;
- adds a GraphQL schema component.

A model can only be represented by one element type.

::: tip
If the model already had rows before you registered the element type (or rows were written while their events were muted), create the missing elements with the `eloquent-elements:sync` [command](../system/cli.md):

```bash
php craft eloquent-elements:sync
php craft eloquent-elements:sync customer
```
:::

## Naming

Every other aspect of the element type is derived from the model, and can be customized by overriding a static method on the element class:

| Method | Default | `Customer` | `OrderLine` |
| --- | --- | --- | --- |
| `displayName()` | The model’s class name, in words | Customer | Order Line |
| `pluralDisplayName()` | The plural of `displayName()` | Customers | Order Lines |
| `refHandle()` | The model’s class name, kebab-cased | `customer` | `order-line` |
| `labelAttribute()` | The model’s `name` or `title` column (unless it’s `$hidden`) | `name` | — |
| `modelAttributes()` | Every column except the primary key, timestamps, soft-delete column, and any named like a native element property | | |
| `cpIndexUri()` | The plural of `refHandle()` | `customers` | `order-lines` |
| `cpNavIcon()` | `database` | | |
| `gqlTypeName()` | `refHandle()`, studly-cased | `Customer` | `OrderLine` |

The Twig query function is named after `refHandle()`, pluralized and camel-cased: `craft.customers()`, `craft.orderLines()`.
A model named `User` or `Entry` derives the same handle as one of Craft’s own element types, so you must override `refHandle()` before you can register it.

Craft uses the label attribute as the element’s title in indexes, editors, cards, and chips.
Without one, elements are labeled “Customer 123.”

## Model Attributes

The element exposes each of the model’s attributes as its own, so `$customer->email` reads and writes `$customer->getModel()->email`.
Each one is also a native field in the element’s [field layout](#field-layouts), and a column, sort option, and search keyword in the element index.

- Values from the control panel are only assigned to attributes the model allows to be mass-assigned (via its `$fillable` or `$guarded` properties).
- Attributes in the model’s `$hidden` property are left out of serialization, index columns, sort options, search keywords, GraphQL, and [sandboxed templates](../development/twig.md).
- A column named like one of the element’s own properties (`title`, `enabled`, `slug`, `uri`, and so on) isn’t exposed. Read it from the model: `$customer->getModel()->title`.

Return validation rules for model attributes from `modelRules()`:

```php
public function modelRules(): array
{
    return [
        'name' => ['required', 'string', 'max:255'],
        'email' => ['required', 'email', Rule::unique('customers', 'email')->ignore($this->getModel()->getKey())],
    ];
}
```

These rules apply when an element is saved from its editor, or when a new element’s draft is applied—but not when its draft is saved, or when the application writes to the model directly.

## Saving and Syncing

Saving an element saves its model, then records the link between the two.
New elements start as unpublished drafts, like any other element; the model’s row is only written when the draft is applied.
Drafts and revisions never touch the model’s table.

In the other direction, Craft listens to the model’s Eloquent events, so writes the application makes outside the control panel keep the element up to date:

| When the app… | The element… |
| --- | --- |
| saves a model (including touching it from a related model) | is created or saved |
| soft-deletes a model | moves to the trash |
| restores a model | is restored |
| deletes a model permanently | is hard-deleted |

These saves skip `modelRules()`.
If a model’s own observer cancels a save, delete, or restore (by returning `false`), the element operation fails, too.

::: warning
Writes that don’t fire model events (like `increment()` and `decrement()` on a model instance, `saveQuietly()`, or query builder updates and deletes) aren’t synced.
Run the `eloquent-elements:sync` command to reconcile elements with their rows afterward.
Every synced write also saves an element, so consider the extra work involved in large imports.
:::

### Trash

What happens to the model when its element is trashed depends on the element type’s `trashBehavior()`:

| Behavior | Element trashed | Element restored | Element hard-deleted |
| --- | --- | --- | --- |
| `ModelTrashBehavior::SoftDelete` | Model soft-deleted | Model restored | Model force-deleted |
| `ModelTrashBehavior::Keep` | Model left alone | Model restored, if the app soft-deleted it | Model deleted |

The default is `SoftDelete` for models that use `SoftDeletes`, and `Keep` otherwise.
[Garbage collection](../system/gc.md) hard-deletes trashed elements (and their models) once the soft-delete duration has passed.

## Querying

`Customer::find()` returns an element query that joins the model’s table, so you can filter and sort by model columns, as well as custom fields:

```php
$customers = Customer::find()
    ->where('company', 'Pixel & Tonic')
    ->notes('Prefers email')
    ->all();
```

The join applies the model’s global scopes (except `SoftDeletes`, which the element’s own trash mirrors), so a tenant scope limits element queries everywhere—including in the control panel and in templates.

To go from a model to its element, use `Customer::findForModel($model)` (which returns `null` if it has none, and ignores global scopes) or `Customer::fromModel($model)` (which returns a new, unsaved element if it has none).
Each element carries its model, so `getModel()` never runs another query.

In templates, query the element type like any other:

```twig
{% for customer in craft.customers().orderBy('name').all() %}
  {{ customer.name }} – {{ customer.email }}
{% endfor %}
```

## Field Layouts

By default, the element editor has a single tab with a text field for each model attribute.
Define your own layout by overriding `defineFieldLayout()`:

```php
use CraftCms\Cms\FieldLayout\FieldLayout;
use CraftCms\Cms\FieldLayout\FieldLayoutTab;
use CraftCms\Cms\FieldLayout\LayoutElements\TextField;

public static function defineFieldLayout(FieldLayout $layout): FieldLayout
{
    return $layout
        ->tab('Contact', fn (FieldLayoutTab $tab) => $tab->add(
            new TextField(['attribute' => 'name', 'label' => 'Name']),
            new TextField(['attribute' => 'email', 'label' => 'Email']),
        ))
        ->tab('Company', fn (FieldLayoutTab $tab) => $tab
            ->add(new TextField(['attribute' => 'company', 'label' => 'Company']))
            ->tip('Shown on invoices.')
            ->field('notes'))
        ->cardView(['email', 'company', 'notes']);
}
```

A `TextField` named after a model attribute adds that attribute as a native field, and `field()` adds a custom field by its handle.
`cardView()` adds model attributes and custom fields to the elements’ cards.

Code-defined layouts aren’t saved.
Instead, their tabs and elements get stable identifiers derived from the element type (fields by attribute or handle, tabs by name, and other elements by their position), and custom field values are stored against those identifiers.
They stay put when a field is reordered or moved to another tab, but are left behind if a field is swapped for one with a different handle.
Custom field values are stored with the element, not the model; read them through the element: `Customer::findForModel($customer)->notes`.

A field layout saved for the element type takes precedence over the code-defined one.

## Control Panel

Each element type gets three routes beneath its `cpIndexUri()`: the element index (`customers`), a route that creates a new element (`customers/new`), and the element editor (`customers/{id}`).
Return `null` from `cpIndexUri()` to omit the index and nav item; elements are then edited at the generic `edit/{id}` URL.

Override `cpNavItem()` to customize the nav item (or return `null` to remove it), and `defineSources()` to add [sources](elements.md) to the index.
Editors include an **Activity** panel that records when a model is created, updated (with the old and new values of each changed attribute), trashed, restored, deleted, or duplicated.

## Relations

To let authors relate other elements to yours, create a field type that extends `CraftCms\Cms\Element\Eloquent\EloquentElementsField`, and return it from the element type’s `relationFieldType()` method:

```php
use CraftCms\Cms\Element\Eloquent\EloquentElementsField;

class CustomersField extends EloquentElementsField
{
    public static function elementType(): string
    {
        return Customer::class;
    }
}
```

```php
public static function relationFieldType(): ?string
{
    return CustomersField::class;
}
```

The field type is registered along with the element type, and works like Craft’s own [relation fields](../system/relations.md), including eager-loading.

## GraphQL

Each element type adds a **Query for customers** component to GraphQL schemas.
Schemas that include it get `customers`, `customer`, and `customerCount` queries (named after `refHandle()`), which accept the usual element arguments, plus one per custom field.

The GraphQL type (named after `gqlTypeName()`) has a field for each custom field and each visible model attribute.
Model attributes are typed by their [casts](laravel:eloquent-mutators#attribute-casting) or column types—cast boolean columns to `boolean` to get a GraphQL `Boolean` on MySQL and SQLite.

Eloquent elements can’t be saved or deleted via GraphQL.

## Permissions

Each element type registers a permission group, with keys namespaced by its `refHandle()`:

| Permission | Key |
| --- | --- |
| View customers | `elements:customer:view` |
| Create customers | `elements:customer:create` |
| Edit customers | `elements:customer:edit` |
| Delete customers | `elements:customer:delete` |

If the application has registered a Laravel [policy](laravel:authorization#creating-policies) for the model, the policy decides instead (using its `viewAny`, `view`, `create`, `update`, and `delete` abilities).
A policy can still check Craft permissions itself:

```php
public function update(User $user, Customer $customer): bool
{
    return $user->can('elements:customer:edit') && ! $customer->isLocked();
}
```

## Limitations

- Elements exist only in the primary site.
- Elements can’t have drafts or revisions, other than the unpublished draft used to create them. That draft’s model attributes are only held in memory, so they’re lost if the user leaves the editor before creating the element.
- There is no control panel screen for designing an Eloquent element type’s field layout or cards.
- Code-defined layouts don’t support generated fields, or an Assets field as the card thumbnail.
- Eloquent elements aren’t available to the [MCP](../system/mcp.md) server.

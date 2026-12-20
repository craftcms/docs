# UI Builder

Throughout the control panel, Craft describes settings screens, element editors, and utilities with a set of _UI builder_ classes in the `CraftCms\Cms\Ui` namespace.

<!-- more -->

These classes roughly correspond to the legacy Twig includes and macros, but provide an output-agnostic, typed API that connects back-end logic to our new front-end web component library.
They also make it significantly easier to inject plugin-provided fields and context: you no longer need to worry about the resulting DOM structure, HTML identifiers, namespacing and nesting, or how JavaScript is registered and bound.
Your forms’ logic (including the behavior of individual [controls](#controls)) can now be entirely driven by the back-end, while remaining [responsive](#refreshing) to user input.

A UI is described once in PHP, and Craft renders it either as [HTML](#html) or with [Inertia](#inertia).
The UI builder is only responsible for presentation: validation, authorization, persistence, routes, and save actions remain the job of the controller that hosts it.
It is not intended for front-end (site) forms.

## Components

Depending on the component you are developing, you’ll be responsible for different amounts of the UI’s structure.
Each of these methods replaces an HTML-returning method from Craft 5:

| Component | Implement… | Instead of… |
| --- | --- | --- |
| [Plugin settings](config.md#settings-form) | `settingsUi()` | `settingsHtml()` |
| Configurable components, like [widgets](widgets.md#settings) | `settingsUi()` | `getSettingsHtml()` |
| [Field type](fields.md#settings) settings | `settingsUi()` | `getSettingsHtml()` |
| [Field type](fields.md#input) inputs | `uiControl()` | `getInputHtml()` |
| Field layout elements | `uiNode()` | `formHtml()` |
| Field layout element and tab settings | `settingsNodes()` | `settingsHtml()` |

Novel features are up to you!
Simple UIs can be [returned as HTML](#html), dynamic ones can be sent as an [Inertia](#inertia) response, and extensible ones can mimic field configuration.

Plugins that still extend the [adapter](adapter.md)’s Yii-era classes can keep their HTML-returning methods; see [Legacy HTML](#legacy-html).

## Structure

The UI builder brings the power of elements’ field layouts to every part of the control panel, but doesn’t require an element, or use of the field layout designer.
You can construct a form programmatically, with reliable function and appearance, and never touch a line of HTML.

Our own field layouts implementation is much thinner in Craft 6.x, acting as a configuration and organization layer rather than a rendering layer; each field layout component delegates its output to a node or [control](#controls).

### UIs

The root of every form is a `CraftCms\Cms\Ui\Ui` object:

```php
$form = Ui::make();
```

A UI can contain any number of _nodes_.
Nodes are either [fields](#fields), UI elements like headings and separators, or containers like [_groups_ or _tabs_](#grouping) that organize other nodes.
A field node holds exactly one [control](#controls), and some controls (like Matrix and Content Block) own nested UIs of their own.

When merging fragments contributed by plugins, we often ask that you return a `CraftCms\Cms\Ui\Ui` instance, but only end up copying its `nodes()` into the main UI using a provided [context](#nesting-context).

::: tip
The following examples contain a lot of [field](#fields)- and [control](#controls)-specific code, which we cover in the corresponding sections.
For now, we’re only concerned with the UI object’s capabilities.
:::

Simple forms can be declared all at once:

```php
use CraftCms\Cms\Ui\Ui;
use CraftCms\Cms\Ui\Controls\Text;
use CraftCms\Cms\Ui\Nodes\Field;
use CraftCms\Cms\Ui\Nodes\Separator;

return Ui::make([
    Field::make(t('API Key', category: 'my-plugin'), Text::make('apiKey'))
        ->instructions(t('The access key you generated when creating your account.', category: 'my-plugin'))
        ->required(),
    Separator::make('advanced-settings'),
    // ...
]);
```

The static form factory method `make()` accepts an array of nodes, and returns a form builder instance, which you can use to manipulate the node list like you would build DOM using JavaScript APIs:

```php
$form = Ui::make([
    // Initial nodes...
]);

// Try loading buckets
try {
    $bucketSelect = Choice::make('bucket')
        ->options(array_map(
            fn (array $bucket): array => ['value' => $bucket->handle, 'label' => $bucket->name],
            $this->getBuckets(),
        ));
    $form->add(Field::make(t('Bucket', category: 'my-plugin'), $bucketSelect));
} catch (VendorException $e) {
    Log::error(sprintf('Failed to load buckets: %s', $e->getMessage()));

    // Failed! Add a message to the form:
    $callout = Callout::make('bucket-list-error', t('The available credentials were not sufficient to populate a list of bucket options. Please check your credentials and try again.', category: 'my-plugin'))->variant('warning')
    $form->add($callout);
}
```

Forms use Laravel’s `Illuminate\Support\Traits\Conditionable` trait, which allows fluid composition of nodes using `->with()`:

```php
$form->when(
    $this->getBuckets(),
    // Buckets are present/“truthy,” and get passed to the callback:
    fn ($f, $buckets) => $f->add(Field::make(/* ... */)),
    // Empty/“falsey” bucket list:
    fn ($f) => $f->add(Callout::make(/* ... */)),
);
```

::: tip
This kind of dynamic messaging works best when the current context is [refreshable](#refreshing), meaning that the form is re-rendered as data changes rather than in response to errors encountered during a submission.
:::

Multiple nodes can be added at a time and spread into the form (`$form->add($a, $b, $c)`), prepended (`$form->prepend($a, $b, $c)`), added as a [group](#nesting-context) (`$form->addGroup($label, $nodes)`), inserted before or after a specific node (`$form->insertBefore()` and `insertAfter()`), or at a specific index (`$form->insertAt($index, $node)`).

When extending a built-in component, these methods allow you to call the parent implementation and cleanly insert additional fields:

```php
class MyField extends Dropdown
{
    // ...

    public function settingsUi(UiContext $context = new UiContext): Ui
    {
        $form = parent::settingsUi($context);

        return $form->insertAfter(/* ... */);
    }
}
```

### Fields

Most traditional inputs begin with a `CraftCms\Cms\Ui\Nodes\Field` instance, which helps establish relationships between the [control](#controls) and its labels, instructions, errors, and actions.

The field factory takes a label and a control:

```php
$backupPrefix = Field::make(t('Filename prefix', category: 'my-plugin'), Text::make('filenamePrefix'));
```

Customize the field instance using its fluent methods:

```php
Field::make(t('Filename prefix', category: 'my-plugin'), Text::make('filenamePrefix'))
    ->instructions(t('Provide the default name for a backup. The plugin appends a timestamp and randomized value.', category: 'my-plugin'))
    ->tip(t('Avoid spaces and other special characters, as they may not be valid for the storage medium.'));
```

Note that we’ve chained these methods onto the _field_, not the _control_.

::: tip
Like forms, fields and other nodes are [conditionable](https://api.laravel.com/docs/13.x/Illuminate/Support/Traits/Conditionable.html), so they can be composed fluidly.
:::

### Controls

A control is an isolated interface that owns one or more inputs or [nested forms](#nesting-context).
Everything from a `textarea` to an inline Matrix editor is a control!

Our built-in control implementations are extremely flexible and solve for _many_ standard input experiences, but you are free to implement a custom one or extend anything in the `CraftCms\Cms\Ui\Controls` namespace for a specific look and feel.
You’ll notice that most controls correspond to an existing [field type](fields.md)—we’ve consolidated much of the layout and rendering into web components, and field types now delegate to controls for their UI.

#### Paths

Every control has a _path_.
Paths determine inputs’ `name`s, as well as what values and errors are gathered from the [context](#nesting-context).

As it renders a form, Craft validates that every resolved path is unique, ensuring that they are…

- …addressable: inputs can be located anywhere in the form tree, using known identifiers.
- …non-overlapping: inputs will not clobber one another based on their eventual order in the DOM.

Paths can be defined locally, without concern for the context that will eventually resolve them.
As a form is [rendered](#rendering), the paths are recursively expanded so that each node is aware of its location within the payload.

Craft throws an error as soon as it discovers a path collision, and will not render an invalid form.

### Grouping

Nodes can be logically or semantically grouped to improve the user’s experience using _containers_.
The most basic container implementation is a _group_:

```php
use CraftCms\Cms\Ui\Nodes\Group;

Group::make('advanced-settings', [
    Field::make(t('Maximum backup age', category: 'my-plugin'), Text::make('maxAge'))
        ->instructions(t('Use a PHP duration expression (i.e: `P1M`) to define the age at which backups will be automatically purged.')),
    Field::make(t('Maximum backups', category: 'my-plugin'), Number::make('maxBackupsCount'))
        ->instructions(t('Keep no more than this number of backups at any one time.', category: 'my-plugin')),
    // ...
]);
```

Groups can have a top-level `label`, and be made `collapsible`:

```php
Group::make('advanced-settings', [
    // ...
])
    ->label(t('Advanced retention policies', category: 'my-plugin'))
    ->collapsible();
```

::: tip
Containers can affect how their child nodes are nested in the resulting DOM or accessibility tree, but do not impact nested controls’ paths.
:::

#### Tabs

Nodes can be split into _tabs_ that control the visibility of their children.
Tabs are hoisted to the top of a form’s interface, and best used when there are no other types of top-level nodes in the form.

```php
use CraftCms\Cms\Ui\Nodes\Tab;

Ui::make([
    Tab::make('schedule', t('Schedule', category: 'my-plugin'), [
        // ...
    ]),
    Tab::make('advanced', t('Advanced', category: 'my-plugin'), [
        // ...
    ]),
]);
```

While tab identifiers do not impact control paths of their child nodes, they must unique within a form; if you are generating tabs dynamically (say, one per entry type), make sure you have a way of avoiding collisions:

```php{4}
$form = Ui::make();

foreach (EntryTypes::getAllEntryTypes() as $entryType) {
    $form->add(Tab::make("settings-types-$entryType->uid", t('{type} Settings', ['type' => $entryType->name], category: 'my-plugin'), [
        // ...
    ]));
}
```

### Templates

You’ll find that directly rendering HTML is rarely necessary, within the form builder.
To bridge the gap as you translate arbitrary _non-control_ markup, we provide a `CraftCms\Cms\Ui\Nodes\TemplateContent` node.

Initialize it with a stable identifier within the form and an HTML string:

```php
use CraftCms\Cms\Ui\Nodes\TemplateContent;

$form->add(TemplateContent::make('setup-instructions', $html));
```

Craft [sanitizes](../compatibility.md#html-purification) the input with custom instructions to prevent leaking form elements (like buttons and inputs).
If you need to inject custom form UI, your markup should be encapsulated in a [control](#controls) class.
For prose, prefer the `MarkdownContent` node.

### Layout

`Group`, `Card`, and `Form` nodes lay out their children with the `direction()`, `gap()`, `align()`, and `wrap()` methods, and `Ui::gap()` sets the space between a UI’s top-level nodes:

```php
use CraftCms\Cms\Ui\Enums\Alignment;
use CraftCms\Cms\Ui\Enums\Direction;
use CraftCms\Cms\Ui\Enums\Spacing;

Ui::make([
    Group::make('details', [/* ... */])->gap(Spacing::Medium),
    Group::make('buttons', [/* ... */])
        ->direction(Direction::Horizontal)
        ->gap(Spacing::Small)
        ->align(Alignment::Center)
        ->wrap(),
])->gap(Spacing::XLarge);
```

Without a layout, children stack vertically with the same space as between fields (`Spacing::Large`).
In a horizontal layout, each child’s `width()` is its share of the row.

A labeled `Group` renders its label as a heading, one level below the labeled group it’s in.
Call `fieldset()` to make it a `<fieldset>` with the label as its `<legend>`, for related inputs that answer one question, or `asField()` to present them as a single field.

### Field Actions

A field can carry _action_ nodes in its heading, like a toggle, a copy button, or a settings menu.
Wrap each control in an `Action` node:

```php
use CraftCms\Cms\Ui\Controls\Checkbox;
use CraftCms\Cms\Ui\Nodes\Action;

Field::make(t('Label'), Text::make('label'))
    ->actions(Action::make(
        Checkbox::make('labelHidden')->label(t('Hide')),
    ));
```

Actions are resolved like any other child node, so each one’s control gets its own [path](#paths), value, mode, and errors, and is submitted with the rest of the form.

Fields whose controls can be both read and written also get **Copy value** and **Paste value** actions, automatically.
A value can only be pasted into a control of the same type, within the same value scope (`Control::valueScope()`, which relation fields set to their field’s UID).

### Forms and Buttons

Most UIs are embedded in a form that belongs to the screen.
A `Form` node sends a separate request of its own when a submit button inside it is pressed, carrying only the values of the controls it contains (merged with its `params()`):

```php
use CraftCms\Cms\Ui\Controls\Choice;
use CraftCms\Cms\Ui\Nodes\Button;
use CraftCms\Cms\Ui\Nodes\Form;

Form::make('invalidate-tags', [
    Field::make(t('Data Caches'), Choice::make('tags')->multiple()->options($options)),
    Button::make('invalidate-tags-submit', t('Invalidate caches'))->variant('accent')->submit(),
])
    ->action(action([CacheController::class, 'invalidateTags']))
    ->confirm(t('Are you sure?'));
```

`method()` sets the HTTP method (`post`, by default).
Errors returned from the request are displayed on the controls within the form.
When rendered as [HTML](#html), a `Form` node outputs its own `<form>` element (with a CSRF token and its params as hidden inputs), so it can’t sit inside the screen’s form.
`Form` nodes aren’t supported in slideouts.

Outside a `Form` node, a `Button` navigates to its `url()`, opens it in a slideout with `slideout()`, or downloads it with `download()`.
`submit()` makes it submit the screen’s form, and `variant()` accepts any `<craft-button>` variant, like `accent`.

### Utilities

[Utilities](../system/control-panel.md#utilities) can return their content as a UI from a static `ui()` method, instead of HTML from `contentHtml()`.
When the whole UI submits to a single action, return a `UtilityForm` from `form()`, and Craft puts its submit button in the page’s footer:

```php
public static function ui(): Ui
{
    return Ui::make([Field::make(t('Find', category: 'my-plugin'), Text::make('find'))]);
}

public static function form(): UtilityForm
{
    return UtilityForm::make(action(FindAndReplaceController::class), t('Replace', category: 'my-plugin'));
}
```

A utility with several actions should leave `form()` unset, and give each action its own [`Form` node](#forms-and-buttons).

## Nesting + Context

UIs are resolved with a `UiContext` instance that holds `values`, `errors`, and a `namespace`, which are used when resolving specific controls.
The context also determines the _control mode_ a set of nodes targets (editable, read-only, or disabled).
This process is covered in greater detail in the [rendering](#rendering) section.

```php
use CraftCms\Cms\Ui\UiContext;

$context = new UiContext(
    namespace: 'settings',
    values: $submittedValues,
    errors: $errors,
);
```

Namespaces and control paths can be expressed as dot-delimited strings (`settings.apiKey`) or lists of segments (`['settings', 'apiKey']`).
They are primarily used to build input `name` attributes and resolve fields’ values and errors in a predictable and safe way.
This replaces the legacy `{% namespace %}` tag, which searched HTML fragments and modified identifiers to match the expected context.

Nodes without a path (like headings and groups) need a stable identifier.
Don’t derive it from the node’s position, or generate it at render time.

### Scopes

To embed another component’s settings in a larger UI, wrap its nodes in a `Scope`:

```php
use CraftCms\Cms\Ui\Nodes\Scope;

$form->add(
    Scope::make('providerSettings', $provider->settingsUi($context)?->nodes() ?? [])
        ->deltaGroupAtNamespace(),
);
```

A scope prefixes the paths of every control within it (including those in nested groups and scopes), so their values and errors are read from and submitted to `providerSettings.*`.
It doesn’t add any markup, or modify the component’s nodes.

Craft normally tracks changes control-by-control.
`deltaGroupAtNamespace()` groups changes at the scope’s path, so editing one of the component’s settings submits all of them, together.
Pass a path relative to the scope to `deltaGroup()` to group them at a deeper level.

## Data + Reactivity

Forms, fields, and controls can be rebuilt each time their data changes, which means you can focus and sculpt the administrative experience based on existing choices.
Craft quietly handles this for built-in component forms (like fields), but custom forms may require a [dedicated controller](#refresh-action).

See `CraftCms\Cms\Plugin\Concerns\HasSettings` and `CraftCms\Cms\Http\Controllers\PluginsController::renderSettingsUi()` for an example of how Craft builds a plugin’s settings screen, then rebuilds its UI as values change.

### Refreshing

In an [Inertia](#inertia) front-end, a _refreshable_ form is re-fetched from the server when certain controls change.
A form’s [context](#nesting-context) controls whether any part of it can be refreshed, and individual controls that should trigger a refresh must be marked `->reactive()`.

::: tip
Contexts are read-only, and must be initialized as refreshable.
You cannot force a context provided by Craft to be refreshable, because the behavior always relies on corresponding back-end plumbing (specifically, a [dedicated controller](#refresh-action) that rebuilds the form).
:::

When a number of controls rely on a “reactive” field, you can wrap them in a [group](#grouping):

```php{11}
$form = Ui::make([
    Field::make(t('Purge backups', category: 'my-plugin'), Lightswitch::make('autoPurge')->reactive()),
]);

$purgeNodes = [];

if ($this->autoPurge) {
    $purgeNodes[] = Field::make(t('Maximum backup age', category: 'my-plugin'), Text::make('maxAge'))
        ->instructions(t('Use a PHP duration expression (i.e: `P1M`) to define the age at which backups will be automatically purged.'));
}

$form->add(Group::make('purge-config', $purgeNodes)->dependsOn('autoPurge'));

return $form;
```

Note that `dependsOn()` is only a hint for the client about where conditional nodes will appear—the group itself must always be present in the form for the associated status signals to work!

A refresh sends a complete snapshot of the refreshable scope’s current values, without saving them.
Values for controls that are hidden by a refresh are held onto by the client (so they reappear if the user changes their mind), but they aren’t submitted.

A control marked `reloadsScreen()` reloads the whole screen instead of refreshing in place, passing its new value in the query string under its path’s last segment.
Unsaved changes are discarded, after the user confirms.

### Modes and Errors

Controls resolve to one of three modes: `editable`, `readOnly`, or `disabled`.
Read-only and disabled controls display their values, but don’t submit them.

::: warning
Hiding or disabling a control is not authorization!
Your controllers must authorize the initial request, every refresh, and every submission.
:::

Errors are keyed by their absolute control paths.
Each error is displayed on the control with the longest matching path; errors that don’t match any control are displayed with the form’s global errors.

### Unsaved Changes

The client owns the user’s unsaved values, along with which fields are dirty or have been touched, focus, and the selected tab.
Payloads from the server (like a refresh) never clear them.
Only the page hosting the UI can discard them, by calling the renderer’s `resetValues()` method (as Craft does when a user discards a provisional draft).

## Text Expansion

Every text field now has access to a variety of powerful auto-completion tools, including environment suggestions and object template expansions.

To provide hints to users, pass any number of triggers and options to a text control:

```php
use CraftCms\Cms\Cp\SelectOptions;

$triggers = SelectOptions::getEnvTextExpanderTriggers();

// Supplement with your own:
$triggers[] = [
    // ...
];

$keyField = Field::make(t('API Key', category: 'my-plugin'), Text::make('apiKey')
    ->textExpanderTriggers($triggers))
    ->instructions(t('The access key you generated when creating your account.', category: 'my-plugin'))
    ->required();
```

Each trigger should have the following format:

```php
[
    'trigger' => '{',
    'boundary' => 'anywhere',
    'label' => t('Tags', category: 'my-plugin'),
    'options' => [
        [
            // (Optional) human-readable UI label:
            'label' => t('Archive', category: 'my-plugin'),
            // Value to be inserted:
            'value' => 'archive',
            // (Optional) additional keywords/synonyms/related strings to match against:
            'keywords' => ['old', 'defunct', 'deprecated'],
            // (Optional)
            'data' => [
                // Reveal an example value, like a redacted environment variable:
                'hint' => 'built-ins/archive',
                // ...
            ],
        ],
        // ...
    ],
    // Max matches to show, within this trigger group: 
    'limit' => 5,
]
```

The input UI can also fetch a dynamic remote data from a `source` specified in the trigger config:

```php
[
    'trigger' => '@',
    'boundary' => 'whitespace',
    'label' => t('People', category: 'my-plugin'),
    // This source is a local “action” URL, but it can be any public endpoint:
    'source' => action('blame/user-list'),
]
```

Remote source URLs are requested with the current “match” fragment appended as a `query` param, and forwards any configured `limit`; this is enforced in the client (the source is not obligated to respect it—but it can be a useful hint if the data is computationally expensive to generate).
The response must be an array of JSON objects with the same schema as `options`, above.
`source` and `options` cannot be combined; options must either be defined as you build the input, or from a remote source.

```
GET https://my-project.ddev.site/actions/blame/user-list?query=rob&limit=5

[
    {
        "label": "Robert",
        "value": "robert"
    },
    {
        "label": "Robin",
        "value": "robin"
    }
]
```

If the shape of a source’s data does not match (or it requires authentication, a non-GET method, etc.), create your own [controller](http.md) to assemble the correct call and translate the response.

::: tip
Static suggestions (like those derived from configuration) should be mapped using `options`; dynamic suggestions should not block the form response, and use `source` to fetch the data asynchronously.
If you make your plugin’s suggestions extensible, assume developers will want to fetch data from a remote source, and use a `source`.

Guard your controllers with appropriate permissions to ensure the application doesn’t leak sensitive information.
:::

### Object Template Suggestions

Any model implementing `CraftCms\Cms\View\Contracts\ProvidesObjectTemplateSuggestions` can own the logic that exposes property expansions:

```php
SelectOptions::getObjectTemplateTextExpanderTriggers(Backup::class);
```

Your static `objectTemplateSuggestions()` method should return a map of suggested strings and their human-readable labels:

```php
public static function objectTemplateSuggestions(): array
{
    return [
        'id' => t('ID'),
        'uid' => t('UID'),
        'filename' => t('Filename'),
        'dateCreated' => t('Created at'),
        'datePushed' => t('Pushed at', category: 'my-plugin'),
        'datePurged' => t('Purged at', category: 'my-plugin'),
        'fileSize' => t('Size', category: 'my-plugin'),
        // ...
    ];
}
```

When selected, the key replaces any matched text, including the trigger character.

## Rendering

UIs are combined with a [context](#nesting-context) into a `UiPayload` by the `UiResolver`.
The payload contains only JSON-safe data: node and control definitions, values, and errors (keyed by path).
It never contains callbacks, raw scripts, or authorization logic.

You may then turn it into a concrete [HTML representation](#html) with the `UiHtmlRenderer`, or send it to the client as an [Inertia](#inertia) page.

### HTML

The UI builder and all nodes and controls assume their HTML output targets an environment that can hydrate built-in or plugin-provided web components, and is not suitable for use in the front-end; inspecting the markup, you’ll see elements like `<craft-input-date-time>` with a combination of native and component-specific HTML attributes.

This controller renders our form as HTML, then hands it off to the control panel response builder, with an `action()` and `redirectUrl()`.
Craft knows to wrap the output in a full-page edit screen:

```php
use CraftCms\Cms\Http\Responses\CpScreenResponse;
use CraftCms\Cms\Ui\Controls\DateTime;
use CraftCms\Cms\Ui\Enums\FieldWidth;
use CraftCms\Cms\Ui\Nodes\Field;
use CraftCms\Cms\Ui\Ui;
use CraftCms\Cms\Ui\UiContext;
use CraftCms\Cms\Ui\UiHtmlRenderer;
use CraftCms\Cms\Ui\UiResolver;
use Illuminate\Http\Request;

readonly class OffsiteBackupsController
{
    public function __construct(
        private UiResolver $uiResolver,
        private UiHtmlRenderer $uiRenderer,
    ) {}

    public function purgeControls(Request $request): CpScreenResponse
    {
        $form = Ui::make([
            Field::make(t('After', category: 'my-plugin'), DateTime::make('after'))->width(FieldWidth::Half),
            Field::make(t('Before', category: 'my-plugin'), DateTime::make('before'))->width(FieldWidth::Half),
        ]);

        $uiPayload = $this->uiResolver->resolve($form, new UiContext(
            values: $request->only(['after', 'before']),
        ));

        return new CpScreenResponse()
            ->title(t('Purge Backups', category: 'my-plugin'))
            ->redirectUrl('offsite-backups')
            ->action('offsite-backups/purge')
            ->contentHtml($this->uiRenderer->render($uiPayload));
    }
}
```

### Inertia

The control panel is built on [Inertia](https://laravel.com/framework/docs/13.x/frontend#inertia), which allows the entire structure and content of a UI to be packed into an efficient JSON payload, and rendered in the client.

Your controller method will look nearly the same, but instead of rendering HTML and calling `contentHtml()`, pass the UI and its context to the response’s `ui()` method:

```php{5-9}
return new CpScreenResponse()
    ->title(t('Purge Backups', category: 'my-plugin'))
    ->redirectUrl('offsite-backups')
    ->action('offsite-backups/purge')
    ->ui($form, $context, props: [
        'submit' => [
            'method' => 'post',
        ],
    ]);
```

`ui()` resolves the UI (if you haven’t already) and renders it with the built-in `Ui` Vue page, which is designed to receive the serialized payload and render a full-page form.
To make your form [refreshable](#refreshing), create the context with `refreshable: true`, and pass a `refreshUrl` prop:

```php
->ui($form, $context, props: [
    'submit' => [
        'method' => 'post',
    ],
    'refreshUrl' => action([OffsiteBackupsController::class, 'renderPurgeUi']),
]);
```

#### Refresh Action

The action responsible for re-rendering a UI can share some logic with the initial view, but it does not need to return a complete `CpScreenResponse`.
The `Ui` page posts the current `values` (and the `scope` that asked to be refreshed) to the `refreshUrl`, and expects the resolved `UiPayload` back under a `ui` key:

```php
use CraftCms\Cms\Support\DateTimeHelper;
use CraftCms\Cms\Ui\UiContext;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;

// ...

public function renderPurgeUi(Request $request): JsonResponse
{
    $values = $request->validate([
        'values' => ['array'],
    ])['values'] ?? [];

    $data = [
        'after' => DateTimeHelper::toDateTime($values['after'] ?? null) ?: null,
        'before' => DateTimeHelper::toDateTime($values['before'] ?? null) ?: null,
    ];

    // Shift the dates as a courtesy, so the range is never inverted:
    if ($data['before'] !== null && $data['after'] !== null && $data['before'] < $data['after']) {
        $data['after'] = $data['before'];
    }

    // Set up a context:
    $context = new UiContext(
        values: $data,
        refreshable: true,
    );

    // UI building is abstracted so we can call it from here and the primary view.
    $form = $this->getPurgeUi($context);

    // Return only the resolved `UiPayload`:
    return new JsonResponse([
        'ui' => $this->uiResolver->resolve($form, $context),
    ]);
}

private function getPurgeUi(UiContext $context): Ui
{
    // Assemble the `Ui` (previously part of the `purgeControls()` action)...
}
```

This action is _not_ concerned with the validity of the data, and it should avoid changing application state based on it.
It must still authorize the request, as the initial view does.
Our simple form could be enhanced with a `Callout` node containing an estimate of the number of backups that would be purged if submitted.

## Validation

Forms (and more specifically, [fields](#fields)) are only concerned with presenting inputs and displaying errors.
A field is only “required” from the perspective of the form builder; no corresponding validation rules are added.
Similarly, validation may have additional constraints (like pattern-matching or uniqueness) that the front-end does not enforce.

Conditional nodes in a form can flag problematic values before the user even sees a validation error—or handle situations where a value might be _valid_, but is likely to present issues down the line (like an expired API key, or a URL that returns a 404).

## Field Layouts

Field layouts are compiled into UIs, too.
The compiler owns each field’s surrounding `Field` node (its label, instructions, required state, width, conditions, and identity), so a [field type](fields.md#input) only provides its editing control.

### Layout Elements

Field layout elements implement `uiNode()` instead of `formHtml()`, and return zero or one root node.
That node may have children, or contain a composite control:

```php
use CraftCms\Cms\FieldLayout\FieldLayoutElementContext;
use CraftCms\Cms\Ui\Contracts\Node;
use CraftCms\Cms\Ui\Nodes\MarkdownContent;

public function uiNode(FieldLayoutElementContext $context): ?Node
{
    return MarkdownContent::make($this->uid, $this->content);
}
```

To add, remove, or reorder nodes after a layout is compiled, listen for the `CraftCms\Cms\FieldLayout\Events\FieldLayoutUiResolving` event.
Don’t alter rendered HTML or the layout’s stored config.

### Layout Element Settings

Tabs and layout elements describe the UI in the field layout designer’s settings slideout by implementing `settingsNodes()`.
Return a list of nodes whose paths are relative to the component’s config, so a control at `heading` is saved as the component’s `heading` setting:

```php
use CraftCms\Cms\Ui\Controls\Text;
use CraftCms\Cms\Ui\Nodes\Field;
use CraftCms\Cms\Ui\UiContext;

protected function settingsNodes(UiContext $context): array
{
    return [
        Field::make(t('Heading', category: 'my-plugin'), Text::make('heading')->value($this->heading)),
    ];
}
```

`settingsUi()` is final for layout components.
It combines `settingsNodes()` with the visibility condition builders from `conditionalSettingsNodes()`, which you can override to append more condition groups (use `conditionGroupNode()` to build a group with the standard user and element condition pair).

The settings UI is refreshable: Craft rebuilds the component from the posted values and resolves the UI again whenever a [reactive](#refreshing) control changes.
Use this rather than client-side scripting when one setting affects another.

### Nested Elements

A `CraftCms\Cms\Element\NestedElementManager` manages elements that belong to an owner, like the entries in a Matrix field or a user’s addresses.
Its `uiControl()` method returns the same nested elements control Craft uses, which displays the elements as cards or an embedded element index, and handles creating, editing, reordering, pasting, duplicating, and deleting them:

```php
use CraftCms\Cms\Ui\Contracts\Control;

public function uiControl(FieldContext $context): Control
{
    return $this->manager()->uiControl($context->path, $context->element, 'cards', [
        'canCreate' => true,
        'sortable' => true,
        'maxElements' => $this->maxItems,
    ]);
}
```

The view mode is `cards`, `cards-grid`, or `index`.
`maxElements` only lets the client disable operations that wouldn’t fit; enforce limits in your element type’s policies and the field’s validation rules.

## Custom Nodes and Controls

Use one of Craft’s nodes or controls whenever one has the value shape and behavior you need.
A custom type is only necessary when neither renderer can display what you need.

A custom node implements `CraftCms\Cms\Ui\Contracts\Node`; container nodes can extend `CraftCms\Cms\Ui\Nodes\Container`.
A custom control can extend `CraftCms\Cms\Ui\Controls\Control`.
Each type needs:

- a stable PHP class;
- a unique component name, like `my-plugin:slug`;
- JSON-safe properties;
- a `renderHtml()` method, for the [HTML](#html) renderer; and
- a Vue component that handles values, modes, errors, submission, and accessibility the same way.

Register the PHP classes as your plugin boots:

```php
use CraftCms\Cms\Ui\UiControlTypes;
use CraftCms\Cms\Ui\UiNodeTypes;

public function boot(UiNodeTypes $nodeTypes, UiControlTypes $controlTypes): void
{
    $nodeTypes->register(Notice::class);
    $controlTypes->register(Slug::class);
}
```

…and the Vue components from your plugin’s [control panel bundle](cp.md#loading-scripts):

```ts
import {registerComponent} from '@craftcms/cp';

registerComponent('my-plugin:notice', () => import('./NoticeNode.vue'));
registerComponent('my-plugin:slug', () => import('./SlugControl.vue'));
```

A control’s Vue component receives its `control` definition, `value`, `label`, `editable`, `invalid`, and `required` props (among others), and emits `update:value` with its new value, plus an optional change kind (`typing` or `discrete`).
Only editable controls may submit a `name`; use the `inputName()` helper from `@craftcms/cp` to build one from the control’s path.
The **Plugins → UI Controls & Modals** section of [Storybook](cp.md#storybook) covers the client-side API in detail.

::: danger
Craft rejects UIs that contain unregistered types or properties that can’t be serialized as JSON.
If a registered component is missing, fails to load, or throws while rendering, the whole UI is invalidated—don’t catch these errors and submit a partial form.
:::

### Observing Values

When an editable control’s value changes on an Inertia page, Craft dispatches a bubbling `craft:ui-value-change` event.
Listen for it on `document` (or an ancestor of the UI) to react to changes without writing a custom control:

```ts
document.addEventListener('craft:ui-value-change', (event) => {
  const {ui, path, value, kind} = event.detail;

  if (path.join('.') !== 'settings.apiKey') {
    return;
  }

  console.log(value, kind);
});
```

`path` is the control’s absolute path, `value` is a snapshot of its new value (which may be an object or array for composite controls), and `kind` is `typing` or `discrete`.
`ui.getValue(path)` reads any other value from the same UI, and `UiValues.active()` (from `@craftcms/cp`) lists the UIs currently on the page.
The initial render, server refreshes, and `resetValues()` don’t emit change events.

This is an observation API, not a save hook or authorization boundary, and it doesn’t apply to [legacy HTML](#legacy-html).

Custom controls can also decide which copied values they accept, and how they’re previewed, with `UiValues.registerValueAcceptor()` and `UiValues.registerValuePreview()`.

## Missing Types

If a field layout refers to a type whose plugin is no longer available, Craft displays a placeholder in its place.
The placeholder doesn’t submit any value, and Craft keeps the original type and config so that re-enabling the plugin restores the layout and its content.

## Legacy HTML

Plugins that extend the [adapter](adapter.md)’s Yii-era component, field, and field layout element classes can keep their `getSettingsHtml()`, `getInputHtml()`, `getStaticHtml()`, `settingsHtml()`, and `formHtml()` methods.
The adapter captures their output (along with any registered scripts and styles) and embeds it in the UI, for both renderers.
Implement the native method in the same class whenever you’re ready to replace it.

Classes that implement Craft’s interfaces directly can opt into the same behavior by pairing an adapter contract with its trait:

- `CraftCms\Yii2Adapter\Ui\Contracts\LegacySettingsComponent` with `CraftCms\Yii2Adapter\Ui\Concerns\LegacySettingsUi`;
- `CraftCms\Yii2Adapter\Field\Contracts\LegacyField` with `CraftCms\Yii2Adapter\Field\Concerns\LegacyFieldControl` and `LegacySettingsUi`.

The adapter’s field layout element base class already uses `CraftCms\Yii2Adapter\FieldLayout\Concerns\LegacyUiNode`.

Legacy HTML refreshes through the same mechanism as native UIs.
File inputs can’t be serialized for a refresh, so they produce an error instead of silently dropping the upload.

## Checklist

Before releasing a plugin UI, test it with both renderers (where the screen supports them), and check:

- values and the names they’re submitted with;
- editable, read-only, and disabled modes;
- errors for the control, its descendants, and the form;
- keyboard operation, focus order, visible focus, screen reader output, contrast, forced colors, and reflow at 320 pixels wide;
- translations for every string;
- refreshes, including how hidden values are restored; and
- missing-type recovery, for any types your plugin stores.

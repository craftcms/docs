# Control Panel

The control panel is a Vue and [Inertia](https://inertiajs.com) application, and plugins build on the same components, composables, and services as Craft’s own pages.

<!-- more -->

Most plugins don’t need to write any JavaScript: settings screens, field inputs, utilities, and element editors are all described in PHP with the [UI builder](forms.md), and many interactive behaviors (like copying text or opening a slideout) can be triggered from [action menu descriptors](elements.md#action-menus).
This page covers what you can do when a feature _does_ need client-side code.

## Storybook

Craft’s component library, along with guides for plugin developers, is published as a [Storybook](https://craftcms-storybook.pages.dev).
The **Plugins** section covers each client-side API in detail, with runnable examples:

- **Getting Started** — Loading your bundle, and the modules it should leave out.
- **Pages & Components** — Inertia pages and the components the server refers to by name.
- **Screens & Slideouts** — Pages that also open in slideouts, and the details column.
- **UI Controls & Modals** — Custom [UI](forms.md#custom-nodes-and-controls) controls and nodes, and server-built forms in a modal.
- **Element Details Panels**, **Element Lists**, **Dashboard Widgets**, **Charts**, **AI Assistant**, **Settings Forms**, and **Utilities**.

Tables like the ones on Craft’s settings screens are covered by the **AdminTable** guide in Storybook.

## Loading Scripts

List your entry points in your plugin’s `$vite` property (see [Assets](assets.md#vite)), and Craft adds them to every control panel page, after its own scripts and before the control panel boots.

The control panel shares a few modules with plugins through an [import map](https://developer.mozilla.org/en-US/docs/Web/HTML/Reference/Elements/script/type/importmap).
Mark them as external in your build so your bundle uses the control panel’s copies:

```js
// vite.config.js
import {defineConfig} from 'vite';
import laravel from 'laravel-vite-plugin';
import vue from '@vitejs/plugin-vue';

export default defineConfig({
  plugins: [
    laravel({input: ['resources/js/cp.ts']}),
    vue({
      template: {
        compilerOptions: {
          isCustomElement: (tag) => tag.startsWith('craft-'),
        },
      },
    }),
  ],
  build: {
    rollupOptions: {
      external: ['vue', '@inertiajs/vue3', '@craftcms/cp', '@craftcms/garnish'],
    },
  },
});
```

| Module | Contents |
| --- | --- |
| `vue` | The control panel’s Vue instance. |
| `@inertiajs/vue3` | The control panel’s Inertia client (`router`, `usePage()`, `useForm()`, and so on). |
| `@craftcms/cp` | Craft’s components, composables, and utilities, and the functions that register a plugin’s pages and components. |
| `@craftcms/garnish` | Garnish, for legacy drag-and-drop, menus, and modals. |

::: warning
Bundling your own copy of Vue or Inertia breaks things in ways that are hard to spot: a second Vue can’t render Craft’s components, and a second Inertia client isn’t connected to the page.
Build your bundle with `vite build` (or `vite build --watch`); Vite’s dev server doesn’t apply these externals.
:::

The `<craft-*>` web components (like `<craft-button>` and `<craft-icon>`) are defined on every control panel page, and don’t need to be imported.

Your entry point runs before the control panel boots, so you can register pages and components from the top level of a module.
For work that needs the control panel to be running, use `onBooting()` or `onBooted()` from `@craftcms/cp`.

## Pages

Register an Inertia page component under a name prefixed with your plugin’s handle:

```ts
// resources/js/cp.ts
import {registerComponent, registerPage} from '@craftcms/cp';

registerPage('my-plugin/Settings', () => import('./pages/Settings.vue'));
registerComponent('my-plugin:notice', () => import('./Notice.vue'));
```

Then render it from a controller, either directly with `Inertia::render('my-plugin/Settings', [...])`, or as part of a control panel screen with `CpScreenResponse::inertiaPage()`.
Core pages take precedence over plugin pages with the same name.

`registerComponent()` makes a component available to the server by name, for [UI controls and nodes](forms.md#custom-nodes-and-controls), [workflow stages](workflows.md#review-ui), and other server-described interfaces.

### Layout Slots

A page renders inside a _shell_ that has named regions for its title, actions, sidebar, details pane, footer, and so on.
Any component rendered by your page can fill one of those regions with the `craft:layout-slot` component, while its markup stays in your component’s scope:

```vue
<script setup lang="ts">
import {resolveComponent} from 'vue';

const LayoutSlot = resolveComponent('craft:layout-slot');
const CpContainer = resolveComponent('craft:cp-container');
</script>

<template>
  <LayoutSlot name="content-actions">
    <craft-button variant="primary">Sync now</craft-button>
  </LayoutSlot>

  <CpContainer>
    <p>Main content…</p>
  </CpContainer>
</template>
```

Filling a region replaces whatever the shell would show there.
`craft:cp-container` pads content so it lines up with the shell’s header.

| Region | Notes |
| --- | --- |
| `title` | Replaces the page’s `<h1>`. |
| `content-actions` | Beside the title. |
| `context-menu` | Beside the breadcrumbs. |
| `content-sidebar` | Replaces the secondary navigation. |
| `subnav-actions` | In the secondary navigation. |
| `content-toolbar`, `content-toolbar-meta`, `content-toolbar-actions` | The toolbar above the content. |
| `content-tabs` | |
| `error-summary` | Replaces the form’s error summary. |
| `content-notices` | The sticky notices bar. |
| `content-details` | Opens the details pane. |
| `content-footer` | |
| `additional-buttons` | In the footer, beside the **Save** menu. |
| `primary-action` | Replaces the **Save** button (but not its menu). |
| `page-header`, `page-footer` | Above and below the whole panel. |

The **Save** button can also be replaced from PHP, with `CpScreenResponse::primaryAction()`.

`craft:layout-slot`, `craft:app-layout`, and `craft:screen-panel` only render on pages your plugin registered—not in components you contribute to other pages (like dashboard widgets or UI nodes).
This keeps plugins from replacing the chrome of pages they don’t own.

### Details Panels

The details pane can hold _panels_, each opened from a rail of icon buttons, like the element editor’s **Info**, **Activity**, and **Versions** panels.
Add one to your own page with `craft:screen-panel`:

```vue
<ScreenPanel id="sync-log" label="Sync log" icon="list" :order="10">
  <SyncLog />

  <template #header-actions>
    <craft-button size="small" variant="plain">Clear</craft-button>
  </template>
</ScreenPanel>
```

To add a panel to the element editor (which isn’t your page), use `registerElementDetailsPanel()` instead.

## Slideouts

Any control panel screen can open in a slideout, without changes to its controller: Craft renders the same Inertia page component (or the server-rendered HTML of a screen that hasn’t been ported to Vue) inside a panel shell.

```ts
import {openSlideout} from '@craftcms/cp';

openSlideout(url, {
  opener: button,
  onSaved: () => router.reload({only: ['widgets']}),
});
```

Pass the `opener` element whenever you have it: Craft returns focus to it when the slideout closes, and uses its position to decide whether the new slideout nests inside an existing one or replaces it.
By default, a successful save in a slideout reloads the page behind it; an `onSaved` callback replaces that with a more targeted refresh.

Within a page, `useIsSlideout()` tells you whether it’s rendering in a slideout, `useSlideoutControl()` can close the slideout or report a save, and `useScreenPageProps()` returns the current screen’s props (in a slideout, Inertia’s `usePage()` still describes the page _behind_ it).
On the server, slideout requests carry an `X-Craft-Container-Id` header, as in Craft 5.

## Messages

Every message the control panel shows (like “Entry saved.”) goes through one queue, whether it was flashed from PHP, returned in a JSON response, or sent from JavaScript.
Craft shows each message once, wherever it came from.

On the server, use the `RespondsWithFlash` helpers or the `CraftCms\Cms\Support\Flash` class (see [Session](session.md#flashes)).
In the browser, use `useMessages()` from `@craftcms/cp`:

```ts
import {useMessages} from '@craftcms/cp';

const messages = useMessages();

messages.success(t('Import complete.'));
messages.error(t('Import failed.'));
```

Code that can’t import `@craftcms/cp` can dispatch a `craft-message` event on `window`, with `{type, message}` as its `detail`.
Legacy scripts can keep using `Craft.cp.displaySuccess()`, `displayNotice()`, and `displayError()`.

Messages about one specific control (like “Email sent” beside a **Test** button) can be shown inline: send the request with `messageTargetHeaders('my-plugin-test')`, and render an `InlineFlash` component with the same `target`.
Messages for a target that isn’t on the page fall back to the normal display.

## Live Preview

Each element editor has its own Live Preview, which plugins can work with through `@craftcms/cp`:

| Export | Description |
| --- | --- |
| `getActivePreview()` | The open preview, or `null`. |
| `getPreviews()` | Every preview on the page, open or not. |
| `refreshPreviews()` | Reloads each open preview whose target auto-refreshes. Call this after changing something the previewed page shows, outside its editor. |
| `onPreviewEvent(event, listener)` | Listens for an event from every preview (like `open`, `switch-target`, or `after-update-iframe`), and returns a function that stops listening. |
| `watchPreviews(callback)` | Calls `callback` for each preview, now and as they’re added. |

Legacy scripts can dispatch a `craft:refresh-previews` event on `window` instead of calling `refreshPreviews()`.
With the [adapter](adapter.md) installed, Craft 5’s `Craft.Preview` API is a shim over these functions; the long-deprecated `Craft.LivePreview` class has been removed.

An element can also be opened directly into Live Preview, without an editor behind it, at `preview/{id}`.

## Legacy Scripts

Asset bundles, `{% js %}` tags, and Garnish-based UI continue to work on pages rendered by Twig templates, and within [legacy HTML](forms.md#legacy-html) embedded in UIs.
New interactivity should be registered from your bundle, as described above, or driven from the server.

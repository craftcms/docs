# Workflows

Plugins can add their own stage types to [workflows](../system/workflows.md), react to workflow activity, and add workflow support to their own element types.

<!-- more -->

## Stage Types

A stage type implements `CraftCms\Cms\Workflow\Contracts\WorkflowStageInterface`.
Extending `CraftCms\Cms\Workflow\Stages\WorkflowStage` gives you the standard [configurable component](forms.md#components) behavior, and Craft’s default review controls.

This stage approves drafts as soon as a workflow reaches it:

```php
namespace MyOrg\Editorial\Workflow;

use CraftCms\Cms\Workflow\Data\WorkflowStageContext;
use CraftCms\Cms\Workflow\Data\WorkflowStageResult;
use CraftCms\Cms\Workflow\Enums\WorkflowStageStatus;
use CraftCms\Cms\Workflow\Stages\WorkflowStage;

use function CraftCms\Cms\t;

class AutomaticApprovalStage extends WorkflowStage
{
    public static function displayName(): string
    {
        return t('Automatic Approval', category: 'editorial');
    }

    public function evaluate(WorkflowStageContext $context): WorkflowStageResult
    {
        return new WorkflowStageResult(
            status: WorkflowStageStatus::Approved,
            message: t('Automatically approved', category: 'editorial'),
            payload: $context->payload,
        );
    }
}
```

Register it with the `CraftCms\Cms\Workflow\WorkflowStageTypes` [registry](registries.md):

```php
use CraftCms\Cms\Workflow\WorkflowStageTypes;
use MyOrg\Editorial\Workflow\AutomaticApprovalStage;

public function boot(WorkflowStageTypes $stageTypes): void
{
    $stageTypes->register(AutomaticApprovalStage::class);
}
```

If a configured stage type becomes unavailable, Craft preserves its settings, and the stage remains pending until the plugin is restored or the workflow is changed.

### Evaluation

Craft calls a stage’s `evaluate()` method when a run reaches it, and whenever the stage reports a new result.
It returns a `WorkflowStageResult` with one of three statuses:

| Status | Result |
| --- | --- |
| `WorkflowStageStatus::Pending` | Wait at this stage. |
| `WorkflowStageStatus::Approved` | Continue to the next stage, or approve the draft if this is the last one. |
| `WorkflowStageStatus::Failed` | Stop the run, with changes requested. |

The `WorkflowStageContext` passed to `evaluate()` has the `draft` under review, the current `run`, the `stage` (as it was snapshotted when the draft was submitted), the stage’s `payload`, and the `previousStages` with their payloads.

The result’s `payload` is stored for the stage, and passed back in the next evaluation.
It must be JSON-encodable, and it is stored as ordinary application data, so don’t put secrets in it.

### Settings

Stage types are configurable components: declare public properties for their settings, validate them in `getRules()`, and return a [UI](forms.md) from `settingsUi()`:

```php
use CraftCms\Cms\Ui\Controls\Text;
use CraftCms\Cms\Ui\Nodes\Field;
use CraftCms\Cms\Ui\Ui;
use CraftCms\Cms\Ui\UiContext;

class WebhookApprovalStage extends WorkflowStage
{
    public string $endpoint = '';

    public function getRules(): array
    {
        return [
            'endpoint' => ['required', 'url:https'],
        ];
    }

    public function settingsUi(UiContext $context = new UiContext): ?Ui
    {
        return Ui::make([
            Field::make(t('Endpoint', category: 'editorial'), Text::make('endpoint'))->required(),
        ]);
    }

    // ...
}
```

Settings are stored in [project config](../system/project-config.md) with the workflow.

### External Results

A stage that waits on another system (like a webhook or a queue job) can return `Pending`, along with whatever it needs to recognize the response later:

```php
public function evaluate(WorkflowStageContext $context): WorkflowStageResult
{
    $requestId = $context->payload['requestId'] ?? $this->client->requestReview($context->draft);

    return new WorkflowStageResult(
        status: WorkflowStageStatus::Pending,
        message: t('Waiting for external approval', category: 'editorial'),
        payload: ['requestId' => $requestId],
    );
}
```

When the decision arrives, report it with the `Workflows` facade, rather than updating the run yourself:

```php
use CraftCms\Cms\Support\Facades\Workflows;
use CraftCms\Cms\Workflow\Data\WorkflowStageContext;
use CraftCms\Cms\Workflow\Data\WorkflowStageResult;
use CraftCms\Cms\Workflow\Enums\WorkflowStageStatus;

Workflows::reportStageResult(
    runId: $runId,
    stageUid: $stageUid,
    result: function (WorkflowStageContext $context) use ($requestId): WorkflowStageResult {
        if (($context->payload['requestId'] ?? null) !== $requestId) {
            // A response to an earlier request:
            return new WorkflowStageResult(WorkflowStageStatus::Pending, t('Ignored a stale response', category: 'editorial'), $context->payload);
        }

        return new WorkflowStageResult(WorkflowStageStatus::Approved, t('Approved by the review service', category: 'editorial'), $context->payload);
    },
);
```

The callback runs while Craft holds the workflow’s lock, and the result is only applied if that stage is still the run’s current, pending stage—so stale responses can’t advance a newer run.

::: warning
`reportStageResult()` protects the workflow’s consistency, but it doesn’t know whether the caller should be trusted.
Authenticate and authorize your webhook or controller before calling it.
:::

### Review UI

A stage can provide Vue components that are displayed above Craft’s default comment and override controls while it is pending (`actionComponent()`), and in its section of the run’s timeline (`summaryComponent()`).
Return a component name from each, and JSON-safe props from the corresponding `actionProps()` and `summaryProps()` methods:

```php
use CraftCms\Cms\User\Contracts\CraftUser;
use CraftCms\Cms\Workflow\Data\WorkflowStageContext;

public function actionComponent(): ?string
{
    return 'editorial:external-approval-actions';
}

public function actionProps(WorkflowStageContext $context, CraftUser $viewer): array
{
    return [
        'requestId' => $context->payload['requestId'] ?? null,
        'canDecide' => $viewer->can('approveExternalReviews'),
    ];
}
```

Register the components from your [control panel bundle](cp.md#pages) with `registerComponent()`.
In addition to its own props, an action component receives the `review` data and the `elementType`, `elementId`, `draftId`, and `siteId` it applies to; after a successful action, it should emit `reviewUpdated` with the review data returned by your endpoint.
A summary component receives the `run` and `stage` it belongs to.

To _replace_ Craft’s default review controls, set `protected bool $showDefaultReviewActions = false;` on your stage class.
Your endpoints are responsible for authorization and validation, and should apply decisions through `reportStageResult()`.

## Events

| Event | Timing |
| --- | --- |
| `CraftCms\Cms\Workflow\Events\WorkflowTransitioning` | Before a user submits, approves, rejects, overrides, restarts, or otherwise changes a run. Set `$event->cancel = true` to prevent it. |
| `CraftCms\Cms\Workflow\Events\WorkflowTransitioned` | After those changes are committed, and when a run is invalidated or an [external result](#external-results) approves or fails a stage. |
| `CraftCms\Cms\Workflow\Events\WorkflowCommented` | After a comment is saved. |

Each transition event has a `transition` property, containing a `CraftCms\Cms\Workflow\Enums\WorkflowTransition` case:

```php
use CraftCms\Cms\Workflow\Enums\WorkflowTransition;
use CraftCms\Cms\Workflow\Events\WorkflowTransitioning;
use Illuminate\Support\Facades\Event;

Event::listen(function (WorkflowTransitioning $event): void {
    if ($event->transition === WorkflowTransition::Submit && ! $this->reviewWindow->isOpen()) {
        $event->cancel = true;
    }
});
```

`WorkflowTransitioning` listeners run inside the transaction, which can still be rolled back, so they should not have side effects.
Send notifications and make other changes from `WorkflowTransitioned` listeners.

Applying an approved draft and stages that approve immediately (as the example above does) are recorded in the run’s activity, but don’t dispatch events of their own.

## Element Types

Entries are the only element type with a built-in workflow setting, but any element type that supports drafts can implement `CraftCms\Cms\Workflow\Contracts\WorkflowableInterface`:

```php
use CraftCms\Cms\Element\Element;
use CraftCms\Cms\Workflow\Contracts\WorkflowableInterface;
use CraftCms\Cms\Workflow\Models\Workflow;

class Release extends Element implements WorkflowableInterface
{
    public static function hasDrafts(): true
    {
        return true;
    }

    public function workflow(): ?Workflow
    {
        return $this->workflowId === null ? null : Workflow::find($this->workflowId);
    }
}
```

Craft then shows the element editor’s workflow controls, and applies approved drafts.
Your plugin is responsible for storing which workflow applies, and for the UI that sets it.

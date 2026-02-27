---
sidebar_position: 1
---

# Scope

The main class of ScopePlus. A Scope tracks tasks (connections, instances, threads, etc.) and cleans them all up together.

```lua
local ScopePlus = require(game.ReplicatedStorage.Modules.ScopePlus)
```

---

## Constructor

### `ScopePlus.new`

```lua
ScopePlus.new(label: string?) -> Scope
```

Creates a new Scope. The optional `label` is used in debug messages and error traces.

```lua
local scope = ScopePlus.new()
local scope = ScopePlus.new("PlayerScope")
```

---

## Static Functions

### `ScopePlus.IsA`

```lua
ScopePlus.IsA(object: any) -> boolean
```

Returns `true` if the given object is a ScopePlus Scope instance.

```lua
if ScopePlus.IsA(maybeScope) then
    maybeScope:Destroy()
end
```

---

### `ScopePlus.setDebugMode`

```lua
ScopePlus.setDebugMode(enabled: boolean) -> ()
```

Enables or disables global debug mode. When enabled, all newly created scopes are registered in a weak-key registry for inspection. Disabling clears the registry.

```lua
ScopePlus.setDebugMode(true)
```

---

### `ScopePlus.getActiveScopes`

```lua
ScopePlus.getActiveScopes() -> { { label: string?, taskCount: number, alive: boolean } }
```

Returns info about all tracked scopes. Requires `setDebugMode(true)`.

```lua
ScopePlus.setDebugMode(true)
-- ... create scopes ...
for _, info in ScopePlus.getActiveScopes() do
    print(info.label, info.taskCount, info.alive)
end
```

---

### `ScopePlus.getActiveScopeCount`

```lua
ScopePlus.getActiveScopeCount() -> number
```

Returns the number of active scopes in the registry. Requires `setDebugMode(true)`.

---

## Core Methods

### `Add`

```lua
Scope:Add(task: Task, name: string?, cleanupMethod: (string | boolean)?) -> Task
```

Adds a task to the scope. Returns the task for chaining.

| Parameter | Type | Description |
|-----------|------|-------------|
| `task` | `Task` | The object to track (connection, instance, thread, function, table) |
| `name` | `string?` | Optional name. If a task with this name already exists, it is cleaned and replaced |
| `cleanupMethod` | `string \| boolean?` | Optional custom cleanup: a method name string, or `true` to force call-as-function |

```lua
scope:Add(connection)
scope:Add(part, "MainPart")
scope:Add(myObj, "Renderer", "Release")  -- calls myObj:Release() on cleanup
```

:::info
Tasks are deduplicated. Adding the same object twice (without a name) is a no-op. Adding with a name always replaces the previous task for that name.
:::

---

### `Remove`

```lua
Scope:Remove(name: string) -> ()
```

Removes a named task and **cleans it up** (calls its cleanup method).

```lua
scope:Remove("CurrentTween")
```

---

### `RemoveNoClean`

```lua
Scope:RemoveNoClean(name: string) -> Task?
```

Removes a named task **without cleaning it**. Returns the removed task so you can take ownership.

```lua
local tween = scope:RemoveNoClean("CurrentTween")
-- tween is still alive, you're now responsible for it
```

---

### `Get`

```lua
Scope:Get(name: string) -> Task?
```

Returns the task registered under the given name, or `nil`.

```lua
local tween = scope:Get("CurrentTween")
```

---

### `Has`

```lua
Scope:Has(name: string) -> boolean
```

Returns `true` if a task with the given name exists.

```lua
if scope:Has("CurrentTween") then
    -- ...
end
```

---

### `AddMany`

```lua
Scope:AddMany(...Task) -> ()
```

Adds multiple tasks at once. `nil` values are silently skipped.

```lua
scope:AddMany(conn1, conn2, part1, part2)
```

---

## Connection Shorthands

### `Connect`

```lua
Scope:Connect(signal: RBXScriptSignal, fn: (...any) -> ()) -> RBXScriptConnection
```

Connects to a signal and tracks the connection. Equivalent to `scope:Add(signal:Connect(fn))`.

```lua
scope:Connect(part.Touched, function(hit)
    print(hit.Name)
end)
```

---

### `Once`

```lua
Scope:Once(signal: RBXScriptSignal, fn: (...any) -> ()) -> RBXScriptConnection
```

Connects to a signal with `:Once()` and tracks the connection.

```lua
scope:Once(player.CharacterAdded, function(character)
    print("First character:", character.Name)
end)
```

---

### `OnEvent`

```lua
Scope:OnEvent(instance: Instance, eventName: string, fn: (...any) -> ()) -> RBXScriptConnection
```

Connects to an event by string name. Validates that the event exists and is an `RBXScriptSignal`.

```lua
scope:OnEvent(part, "Touched", function(hit) end)
scope:OnEvent(player, "CharacterAdded", function(char) end)
```

---

### `Spawn`

```lua
Scope:Spawn(fn: (...any) -> ...any, ...any) -> thread
```

Spawns a new thread via `task.spawn` and tracks it. The thread is cancelled on cleanup.

```lua
scope:Spawn(function()
    print("Running immediately!")
end)
```

---

### `Delay`

```lua
Scope:Delay(seconds: number, fn: (...any) -> ...any, ...any) -> thread
```

Spawns a delayed thread via `task.delay` and tracks it.

```lua
scope:Delay(5, function()
    print("5 seconds later")
end)
```

---

### `Defer`

```lua
Scope:Defer(fn: (...any) -> ...any, ...any) -> thread
```

Spawns a deferred thread via `task.defer` and tracks it.

```lua
scope:Defer(function()
    print("Runs on next resumption cycle")
end)
```

---

### `Interval`

```lua
Scope:Interval(seconds: number, fn: () -> ()) -> thread
```

Creates a repeating interval that calls `fn` every `seconds`. The underlying thread is cancelled on cleanup.

```lua
scope:Interval(1, function()
    print("Every second")
end)
```

---

## Instance Helpers

### `New`

```lua
Scope:New(className: string, properties: { [string]: any }?) -> Instance
```

Creates a new Instance, applies properties, and tracks it. `Parent` is always set last.

```lua
local part = scope:New("Part", {
    Size = Vector3.new(4, 1, 4),
    Color = Color3.new(1, 0, 0),
    Anchored = true,
    Parent = workspace,
})
```

:::tip
Properties that fail to set (e.g., invalid property names) are warned about but don't throw errors.
:::

---

### `Clone`

```lua
Scope:Clone(template: Instance, parent: Instance?, name: string?) -> Instance
```

Clones a template instance, optionally sets parent and name, and tracks it.

```lua
local clone = scope:Clone(template, workspace, "Enemy1")
```

---

### `Tween`

```lua
Scope:Tween(instance: Instance, tweenInfo: TweenInfo, properties: { [string]: any }, name: string?) -> Tween
```

Creates a tween via `TweenService:Create()`, plays it, and tracks it. Optionally named (replaces previous tween with same name).

```lua
scope:Tween(part, TweenInfo.new(1, Enum.EasingStyle.Quad), {
    Position = Vector3.new(0, 10, 0),
}, "MoveTween")
```

---

## Observation

### `OnProperty`

```lua
Scope:OnProperty(instance: Instance, property: string, fn: (newValue: any) -> ()) -> RBXScriptConnection
```

Watches a property for changes. The callback receives the new value.

```lua
scope:OnProperty(part, "Color", function(newColor)
    print("Color changed to", newColor)
end)
```

---

### `OnAttribute`

```lua
Scope:OnAttribute(instance: Instance, attribute: string, fn: (newValue: any) -> ()) -> RBXScriptConnection
```

Watches an attribute for changes. The callback receives the new value.

```lua
scope:OnAttribute(enemy, "Health", function(newHealth)
    print("Health:", newHealth)
end)
```

---

### `OnChildAdded`

```lua
Scope:OnChildAdded(parent: Instance, fn: (child: Instance) -> (), processExisting: boolean?) -> RBXScriptConnection
```

Watches for children being added. If `processExisting` is `true`, calls `fn` for all current children first (via `task.spawn`).

```lua
scope:OnChildAdded(folder, function(child)
    print("Added:", child.Name)
end, true)  -- also processes existing children
```

---

### `OnChildRemoved`

```lua
Scope:OnChildRemoved(parent: Instance, fn: (child: Instance) -> ()) -> RBXScriptConnection
```

Watches for children being removed.

```lua
scope:OnChildRemoved(folder, function(child)
    print("Removed:", child.Name)
end)
```

---

### `OnDescendantAdded`

```lua
Scope:OnDescendantAdded(ancestor: Instance, fn: (descendant: Instance) -> (), processExisting: boolean?) -> RBXScriptConnection
```

Watches for descendants being added. If `processExisting` is `true`, calls `fn` for all current descendants first.

---

### `OnDescendantRemoved`

```lua
Scope:OnDescendantRemoved(ancestor: Instance, fn: (descendant: Instance) -> ()) -> RBXScriptConnection
```

Watches for descendants being removed (uses `DescendantRemoving` internally).

---

## Collection Tracking

### `TrackTag`

```lua
Scope:TrackTag(tagName: string, onAdded: (Instance) -> Task?, onRemoved: ((Instance) -> ())?) -> ()
```

Tracks instances with a CollectionService tag. See the [Collection Tracking Guide](/docs/guides/collection-tracking) for details.

| Parameter | Type | Description |
|-----------|------|-------------|
| `tagName` | `string` | The CollectionService tag to track |
| `onAdded` | `(Instance) -> Task?` | Called for each tagged instance. Return a task for per-instance cleanup |
| `onRemoved` | `((Instance) -> ())?` | Optional callback when tag is removed from an instance |

```lua
scope:TrackTag("Enemy", function(enemy)
    local enemyScope = ScopePlus.new()
    enemyScope:LinkToInstance(enemy)
    return enemyScope
end)
```

---

## Reactive State

### `Value`

```lua
Scope:Value(initial: any, options: { Equals: ((any, any) -> boolean)? }?) -> Value
```

Creates a reactive [Value](/docs/api/value) and tracks it. See [Value API](/docs/api/value).

```lua
local health = scope:Value(100)
local data = scope:Value({}, { Equals = deepEqual })
```

---

### `Computed`

```lua
Scope:Computed(fn: () -> any) -> Computed
```

Creates a reactive [Computed](/docs/api/computed) and tracks it. See [Computed API](/docs/api/computed).

```lua
local doubled = scope:Computed(function()
    return health:Get() * 2
end)
```

---

### `Watch`

```lua
Scope:Watch(fn: () -> ()) -> Watch
```

Creates a reactive [Watch](/docs/api/watch) and tracks it. See [Watch API](/docs/api/watch).

```lua
scope:Watch(function()
    print("Health:", health:Get())
end)
```

---

### `Effect`

```lua
Scope:Effect(fn: () -> ()) -> Watch
```

Alias for `Watch`. Use when emphasizing side-effects with cleanup.

```lua
scope:Effect(function()
    local conn = event:Connect(handler)
    return function() conn:Disconnect() end
end)
```

---

### `Derive`

```lua
Scope:Derive(value: Value, mapFn: (any) -> any) -> Computed
```

Shorthand for creating a Computed from a single Value.

```lua
local doubled = scope:Derive(health, function(v) return v * 2 end)
```

---

### `Batch`

```lua
Scope:Batch(fn: () -> ()) -> ()
```

Batches multiple `Value:Set()` calls, deferring notifications until the batch ends.

```lua
scope:Batch(function()
    x:Set(1)
    y:Set(2)  -- Computed depending on both re-evaluates only once
end)
```

---

### `Ref`

```lua
Scope:Ref(initial: any) -> { Value: any }
```

Creates a non-reactive mutable reference. `Value` is set to `nil` on cleanup.

```lua
local ref = scope:Ref(nil)
ref.Value = someObject
```

---

## Timers

### `Timer`

```lua
Scope:Timer(duration: number, callback: () -> (), config: TimerConfig?) -> Timer
```

Creates a managed [Timer](/docs/api/timer) and tracks it. See [Timer API](/docs/api/timer).

```lua
local timer = scope:Timer(5, function()
    print("Done!")
end)

scope:Timer(1, function()
    print("Tick!")
end, { Repeating = true, MaxIterations = 10 })
```

**TimerConfig:**

| Field | Type | Default | Description |
|-------|------|---------|-------------|
| `Repeating` | `boolean?` | `false` | Whether the timer restarts after completing |
| `StartPaused` | `boolean?` | `false` | Create in paused state |
| `MaxIterations` | `number?` | `nil` | Stop repeating after this many iterations |

---

### `Debounce`

```lua
Scope:Debounce(seconds: number, fn: (...any) -> ...any, options: { MaxWait: number? }?) -> Debounce
```

Creates a debounced function. Delays execution until no calls for `seconds`. Returns a callable object.

```lua
local search = scope:Debounce(0.3, function(query)
    performSearch(query)
end)

-- With max wait (forces execution after 2s even if still calling)
local search = scope:Debounce(0.3, function(query)
    performSearch(query)
end, { MaxWait = 2 })

search("hello")  -- call it like a function
search("hello w")  -- resets the timer
search("hello wo")  -- resets again
-- fires 0.3s after last call
```

**Methods on the returned handle:**
- `Cancel()` / `Destroy()` - cancels any pending execution

---

### `Throttle`

```lua
Scope:Throttle(seconds: number, fn: (...any) -> ...any) -> Throttle
```

Creates a throttled function. Executes at most once per `seconds`. Includes trailing edge execution.

```lua
local move = scope:Throttle(0.1, function(position)
    updatePosition(position)
end)

move(pos1)  -- executes immediately
move(pos2)  -- queued, executes after 0.1s
```

**Methods on the returned handle:**
- `Cancel()` / `Destroy()` - cancels any pending trailing execution

---

## Built-in Creation

### `Signal`

```lua
Scope:Signal() -> Signal
```

Creates a new SignalPlus signal and tracks it. Destroyed on cleanup.

```lua
local onHit = scope:Signal()
onHit:Connect(function(damage)
    print("Hit for", damage, "damage")
end)
onHit:Fire(25)
```

---

### `Promise`

```lua
Scope:Promise(executor: (resolve, reject, onCancel) -> ()) -> Promise
```

Creates a new [Promise](/docs/api/promise) and tracks it. Cancelled on cleanup.

```lua
scope:Promise(function(resolve, reject, onCancel)
    local thread = task.delay(3, function()
        resolve("done")
    end)
    onCancel(function()
        task.cancel(thread)
    end)
end):Then(function(result)
    print(result)
end)
```

---

### `Scope` (Child)

```lua
Scope:Scope() -> Scope
```

Creates a child Scope that is auto-destroyed when the parent cleans.

```lua
local child = scope:Scope()
-- child:Destroy() is called when scope:Clean() or scope:Destroy() runs
```

---

## Lifecycle

### `LinkToInstance`

```lua
Scope:LinkToInstance(instance: Instance) -> RBXScriptConnection
```

Destroys the scope when the instance is destroyed.

```lua
scope:LinkToInstance(character)
```

---

### `LinkToPlayer`

```lua
Scope:LinkToPlayer(player: Player) -> RBXScriptConnection?
```

Destroys the scope when the player leaves. If the player has already left, destroys immediately and returns `nil`.

```lua
scope:LinkToPlayer(player)
```

---

### `LinkToAttribute`

```lua
Scope:LinkToAttribute(instance: Instance, attribute: string, destroyValue: any?) -> RBXScriptConnection?
```

Destroys the scope based on an attribute:
- If `destroyValue` is provided: destroys when the attribute equals that value
- If `destroyValue` is `nil`: destroys on any attribute change

If the condition is already met, destroys immediately and returns `nil`.

```lua
scope:LinkToAttribute(enemy, "Dead", true)  -- destroy when Dead == true
scope:LinkToAttribute(phase, "Phase")        -- destroy on any Phase change
```

---

### `Clean`

```lua
Scope:Clean() -> ()
```

Cleans all tasks in **LIFO order** (last added, first cleaned). The scope remains alive and can accept new tasks.

Fires the `OnCleaned` signal after cleanup completes.

```lua
scope:Clean()
scope:Add(newPart)  -- still works
```

---

### `Destroy`

```lua
Scope:Destroy() -> ()
```

Permanently destroys the scope. Fires `OnDestroyed` before cleanup, then calls `Clean()`, then destroys lifecycle signals.

Any further use of the scope throws an error.

```lua
scope:Destroy()
scope:Add(part)  -- ERROR: Cannot use a destroyed Scope
```

---

## Lock / Unlock

### `Lock`

```lua
Scope:Lock() -> ()
```

Prevents any `Add`, `Remove`, or `RemoveNoClean` calls. Attempting to modify a locked scope throws an error.

---

### `Unlock`

```lua
Scope:Unlock() -> ()
```

Removes the lock, allowing modifications again.

---

### `IsLocked`

```lua
Scope:IsLocked() -> boolean
```

Returns whether the scope is currently locked.

---

## Lifecycle Signals

These signals are **lazily created** and cost nothing if never accessed.

### `GetOnTaskAdded`

```lua
Scope:GetOnTaskAdded() -> Signal
```

Returns a signal that fires whenever a task is added. Callback receives the task.

```lua
scope:GetOnTaskAdded():Connect(function(task)
    print("Added:", typeof(task))
end)
```

---

### `GetOnCleaned`

```lua
Scope:GetOnCleaned() -> Signal
```

Returns a signal that fires after `Clean()` completes.

---

### `GetOnDestroyed`

```lua
Scope:GetOnDestroyed() -> Signal
```

Returns a signal that fires when `Destroy()` is called (before cleanup runs).

---

## Info & Debug

### `IsAlive`

```lua
Scope:IsAlive() -> boolean
```

Returns `true` if the scope has not been destroyed.

---

### `Count`

```lua
Scope:Count() -> number
```

Returns the number of tracked tasks.

---

### `Names`

```lua
Scope:Names() -> { string }
```

Returns a list of all named task keys.

---

### `SetDebug`

```lua
Scope:SetDebug(enabled: boolean) -> ()
```

Enables or disables debug logging for this specific scope. When enabled, logs `Add`, `Remove`, `Replace`, `Clean`, and `Destroy` operations.

---

### `Explain`

```lua
Scope:Explain() -> { [string]: any }
```

Returns a diagnostic snapshot of the scope's internal state.

```lua
local info = scope:Explain()
--[[
{
    Alive = true,
    Cleaning = false,
    Debug = false,
    Label = "MyScope",
    Locked = false,
    TaskCount = 5,
    NamedTasks = {"ActiveTween", "MainPart"},
    TasksByType = {Instance = 2, RBXScriptConnection = 3},
    ChildScopes = 1,
}
]]
```

---

## Sub-Modules

The ScopePlus module exposes its sub-modules directly:

```lua
ScopePlus.Promise  -- PromisePlus module
ScopePlus.Timer    -- Timer module (newTimer, createDebounce, createThrottle)
ScopePlus.State    -- State module (newValue, newComputed, newWatch, beginBatch, endBatch)
```

These are used internally but can also be accessed directly for advanced use cases.

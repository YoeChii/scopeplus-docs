---
sidebar_position: 2
---

# Types

ScopePlus provides centralized type definitions in the `Types` sub-module for type-safe annotations in your code.

```lua
local Types = require(game.ReplicatedStorage.Modules.ScopePlus.Types)
```

## Usage

Use these types to annotate function parameters and return values:

```lua
local Types = require(game.ReplicatedStorage.Modules.ScopePlus.Types)

local function createEnemy(scope: Types.Scope)
    local health = scope:Value(100)
    -- fully typed!
end

local function handleTask(task: Types.Task)
    -- accepts any valid cleanup type
end
```

---

## Task

```lua
type Task = Instance
    | RBXScriptConnection
    | thread
    | (...any) -> ...any
    | { Destroy: (any) -> () }
    | { Disconnect: (any) -> () }
    | { Cancel: (any) -> () }
```

A union type representing anything ScopePlus can auto-detect cleanup for. This includes:

- **Instance** - cleaned via `:Destroy()`
- **RBXScriptConnection** - cleaned via `:Disconnect()`
- **thread** - cleaned via `task.cancel()`
- **function** - called directly
- **Table with Destroy/Disconnect/Cancel** - the appropriate method is called

---

## PromiseStatus

```lua
type PromiseStatus = "Pending" | "Resolved" | "Rejected" | "Cancelled"
```

The four possible states of a Promise.

---

## Promise

```lua
type Promise = {
    Then: (self: Promise, onResolve: ((any) -> any)?, onReject: ((any) -> any)?) -> Promise,
    Catch: (self: Promise, onReject: (any) -> any?) -> Promise,
    Finally: (self: Promise, fn: () -> ()) -> Promise,
    Timeout: (self: Promise, seconds: number, message: string?) -> Promise,
    Cancel: (self: Promise) -> (),
    Await: (self: Promise) -> (boolean, any),
    Status: (self: Promise) -> PromiseStatus,
    Destroy: (self: Promise) -> (),
}
```

---

## TimerStatus

```lua
type TimerStatus = "Running" | "Paused" | "Completed" | "Cancelled"
```

The four possible states of a Timer.

---

## Timer

```lua
type Timer = {
    Pause: (self: Timer) -> (),
    Resume: (self: Timer) -> (),
    Restart: (self: Timer) -> (),
    Cancel: (self: Timer) -> (),
    GetElapsed: (self: Timer) -> number,
    GetRemaining: (self: Timer) -> number,
    GetStatus: (self: Timer) -> TimerStatus,
    Destroy: (self: Timer) -> (),
}
```

---

## TimerConfig

```lua
type TimerConfig = {
    Repeating: boolean?,
    StartPaused: boolean?,
    MaxIterations: number?,
}
```

| Field | Type | Default | Description |
|-------|------|---------|-------------|
| `Repeating` | `boolean?` | `false` | Restart the timer after each completion |
| `StartPaused` | `boolean?` | `false` | Create the timer in a paused state |
| `MaxIterations` | `number?` | `nil` (infinite) | Maximum number of repeat cycles before auto-completing |

---

## DebounceOptions

```lua
type DebounceOptions = {
    MaxWait: number?,
}
```

| Field | Type | Description |
|-------|------|-------------|
| `MaxWait` | `number?` | Maximum time (seconds) to defer execution. Forces a call even if debounce keeps resetting |

---

## ValueOptions

```lua
type ValueOptions = {
    Equals: ((any, any) -> boolean)?,
}
```

| Field | Type | Description |
|-------|------|-------------|
| `Equals` | `((any, any) -> boolean)?` | Custom equality function. Defaults to `rawequal`. Return `true` to suppress the update |

---

## Value

```lua
type Value = {
    Get: (self: Value) -> any,
    Set: (self: Value, value: any) -> (),
    Peek: (self: Value) -> any,
    Changed: Signal,  -- fires (newValue, oldValue)
    Destroy: (self: Value) -> (),
}
```

---

## Computed

```lua
type Computed = {
    Get: (self: Computed) -> any,
    Peek: (self: Computed) -> any,
    GetError: (self: Computed) -> string?,
    HasError: (self: Computed) -> boolean,
    Retry: (self: Computed) -> (),
    Changed: Signal,  -- fires (newValue, oldValue)
    Destroy: (self: Computed) -> (),
}
```

---

## Watch

```lua
type Watch = {
    Destroy: (self: Watch) -> (),
}
```

---

## Ref

```lua
type Ref = {
    Value: any,
}
```

A simple mutable container with no reactivity.

---

## Scope

The full Scope type with all methods. See the [Scope API](/docs/api/scope) for detailed documentation of each method.

```lua
type Scope = {
    -- Core
    Add, Remove, RemoveNoClean, Get, Has, AddMany,
    -- Connection shorthands
    Connect, Once, Spawn, Delay, Defer, Interval, OnEvent,
    -- Instance helpers
    New, Clone, Tween,
    -- Observation
    OnProperty, OnAttribute, OnChildAdded, OnChildRemoved,
    OnDescendantAdded, OnDescendantRemoved,
    -- Collection tracking
    TrackTag,
    -- Reactive state
    Value, Computed, Watch, Effect, Derive, Batch, Ref,
    -- Timers
    Timer, Debounce, Throttle,
    -- Built-in creation
    Signal, Promise, Scope,
    -- Lifecycle
    LinkToInstance, LinkToPlayer, LinkToAttribute, Clean, Destroy,
    -- Lock/Unlock
    Lock, Unlock, IsLocked,
    -- Lifecycle signals
    GetOnTaskAdded, GetOnCleaned, GetOnDestroyed,
    -- Info & debug
    IsAlive, Count, Names, SetDebug, Explain,
}
```

---

## ScopePlusModule

```lua
type ScopePlusModule = {
    new: (label: string?) -> Scope,
    IsA: (object: any) -> boolean,
    Promise: any,
    Timer: any,
    State: any,
    setDebugMode: (enabled: boolean) -> (),
    getActiveScopes: () -> { { label: string?, taskCount: number, alive: boolean } },
    getActiveScopeCount: () -> number,
}
```

The type of the module itself (what you get from `require()`).

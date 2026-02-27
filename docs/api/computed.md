---
sidebar_position: 4
---

# Computed

A derived reactive value that auto-recomputes when its dependencies change. Dependencies are automatically tracked via `:Get()` calls inside the computation function.

## Creating a Computed

Always create Computeds through a Scope:

```lua
local health = scope:Value(100)
local maxHealth = scope:Value(200)

local healthPercent = scope:Computed(function()
    return health:Get() / maxHealth:Get()
end)

print(healthPercent:Get())  -- 0.5
```

Or use `Derive` for single-value mappings:

```lua
local doubled = scope:Derive(health, function(v) return v * 2 end)
```

---

## Methods

### `Get`

```lua
Computed:Get() -> any
```

Returns the current computed value. **Registers as a dependency** when called inside another `Computed` or `Watch`, enabling chained reactive graphs.

```lua
local percent = healthPercent:Get()  -- 0.5
```

---

### `Peek`

```lua
Computed:Peek() -> any
```

Returns the current computed value **without registering** as a dependency.

```lua
-- Read without creating a dependency
local snapshot = healthPercent:Peek()
```

---

### `GetError`

```lua
Computed:GetError() -> string?
```

Returns the error message if the last evaluation threw an error, or `nil` if it succeeded.

```lua
if healthPercent:GetError() then
    warn("Computed failed:", healthPercent:GetError())
end
```

---

### `HasError`

```lua
Computed:HasError() -> boolean
```

Returns `true` if the last evaluation produced an error.

```lua
if healthPercent:HasError() then
    healthPercent:Retry()
end
```

---

### `Retry`

```lua
Computed:Retry() -> ()
```

Manually re-evaluates the computation. Useful after fixing the condition that caused an error.

```lua
healthPercent:Retry()
```

---

### `Destroy`

```lua
Computed:Destroy() -> ()
```

Unsubscribes from all dependencies, clears listeners, and destroys the Changed signal. Called automatically when the owning scope cleans up.

---

## Properties

### `Changed`

```lua
Computed.Changed: Signal  -- fires (newValue: any, oldValue: any)
```

Fires after the computed value changes. Only fires when the new result differs from the previous one.

```lua
healthPercent.Changed:Connect(function(newVal, oldVal)
    print("Health %:", oldVal, "->", newVal)
end)
```

---

## How It Works

1. On creation, the function runs immediately to capture initial dependencies and value
2. Any `Value:Get()` or `Computed:Get()` calls during evaluation register as dependencies
3. The Computed subscribes to synchronous internal notifications from all dependencies
4. When any dependency changes, the function re-runs automatically
5. If the new result differs from the old result, downstream listeners are notified

### Dependency Re-Tracking

Dependencies are re-captured on every evaluation. This means conditional dependencies work naturally:

```lua
local useMetric = scope:Value(true)
local meters = scope:Value(100)
local feet = scope:Value(328)

local distance = scope:Computed(function()
    if useMetric:Get() then
        return meters:Get() .. "m"  -- depends on useMetric + meters
    else
        return feet:Get() .. "ft"   -- depends on useMetric + feet
    end
end)
```

When `useMetric` is `true`, changes to `feet` don't trigger re-evaluation (it's not a dependency in that branch).

---

## Error Recovery

If the computation function throws, the Computed:

1. Stores the error string (accessible via `:GetError()`)
2. Logs a warning: `[ScopePlus.State] Computed error: ...`
3. Keeps the previous value (doesn't update)
4. Stays subscribed to dependencies that were captured before the error
5. Automatically retries when those dependencies change

This means Computeds can self-heal when the underlying data becomes valid again.

---

## Circular Dependency Detection

If a Computed tries to read itself (directly or through a chain), ScopePlus detects the cycle:

```lua
-- DON'T do this
local a = scope:Computed(function()
    return a:Get() + 1  -- circular!
end)
```

When detected, it warns `[ScopePlus.State] Circular dependency detected in Computed, keeping stale value` and returns the previous value.

---

## Important Notes

:::warning
The computation function **must be synchronous**. Do not use `task.wait()`, `:WaitForChild()`, or any yielding calls inside a Computed.
:::

:::tip
Use `:Peek()` to read Values without creating dependencies. This is useful when you need a value for a calculation but don't want to re-run when it changes.
:::

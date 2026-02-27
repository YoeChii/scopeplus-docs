---
sidebar_position: 5
---

# Watch

A reactive side-effect that re-runs whenever its dependencies change. Watches run immediately on creation to capture initial dependencies and execute the initial side-effect.

`Effect` is an alias for `Watch`.

## Creating a Watch

Always create Watches through a Scope:

```lua
local health = scope:Value(100)

scope:Watch(function()
    print("Health is now:", health:Get())
end)
-- Prints immediately: "Health is now: 100"

health:Set(50)
-- Prints: "Health is now: 50"
```

---

## Cleanup Functions

If the Watch callback returns a function, it is stored as a **cleanup function**. The cleanup runs:

- **Before each re-run** (when dependencies change)
- **On destroy** (when the scope cleans up)

```lua
scope:Watch(function()
    local speed = walkSpeed:Get()

    local conn = RunService.Heartbeat:Connect(function()
        moveAt(speed)
    end)

    return function()
        conn:Disconnect()
    end
end)
```

This pattern is useful for managing resources that need to be recreated when reactive values change.

---

## Effect (Alias)

`Effect` is exactly the same as `Watch`. Use whichever name better communicates intent:

```lua
-- "Watch" emphasizes observation
scope:Watch(function()
    print("Score:", score:Get())
end)

-- "Effect" emphasizes side-effects with cleanup
scope:Effect(function()
    local listener = EventBus:Subscribe("chat", handler)
    return function()
        listener:Unsubscribe()
    end
end)
```

---

## Methods

### `Destroy`

```lua
Watch:Destroy() -> ()
```

Stops the Watch permanently:

1. Runs the current cleanup function (if any)
2. Unsubscribes from all dependencies
3. Marks as not alive (prevents further re-runs)

Called automatically when the owning scope cleans up.

---

## How It Works

1. On creation, the callback runs immediately
2. Any `Value:Get()` or `Computed:Get()` calls during execution register as dependencies
3. The Watch subscribes to synchronous internal notifications from all dependencies
4. When any dependency changes:
   - Previous cleanup function runs (if returned)
   - Old dependency subscriptions are cleared
   - The callback re-runs, capturing new dependencies
   - New cleanup function is stored (if returned)

### Dependency Re-Tracking

Like Computed, dependencies are re-captured on every run:

```lua
local showDetails = scope:Value(false)
local details = scope:Value("...")

scope:Watch(function()
    if showDetails:Get() then
        print("Details:", details:Get())
    else
        print("Hidden")
    end
end)

-- When showDetails is false, changes to `details` don't trigger re-run
```

---

## Error Handling

If the Watch callback throws an error:

- The error is caught and logged: `[ScopePlus.State] Watch error: ...`
- The cleanup function from the previous run is NOT replaced
- The Watch does NOT capture dependencies from the failed run (so it won't auto-retry unless existing deps change)

---

## Important Notes

:::warning
Watch callbacks **must be synchronous**. Do not use `task.wait()`, `:WaitForChild()`, or any yielding calls inside a Watch.
:::

:::tip
A Watch runs immediately on creation. If you only want to react to future changes, guard with a flag:
```lua
local initialized = false
scope:Watch(function()
    local val = myValue:Get()
    if not initialized then
        initialized = true
        return
    end
    -- Only runs on changes after creation
    handleChange(val)
end)
```
:::

:::tip
For read-only derived values, prefer `Computed` over `Watch`. Use `Watch`/`Effect` for side-effects (updating UI, printing, connecting external systems).
:::

---
sidebar_position: 2
---

# Reactive State

ScopePlus includes a reactive state system inspired by SolidJS and Vue. It gives you auto-tracking dependencies, computed values, and watchers, all tied to scope lifecycle.

## Value

An observable wrapper around any Luau value.

```lua
local scope = ScopePlus.new()
local health = scope:Value(100)

health:Get()    -- 100
health:Set(75)  -- updates and notifies listeners
health:Get()    -- 75
```

### Peek (Non-Tracking Read)

Inside a `Computed` or `Watch`, `:Get()` registers as a dependency. Use `:Peek()` to read without tracking:

```lua
local count = scope:Value(0)

scope:Watch(function()
    -- Does NOT re-run when count changes
    print("Count is:", count:Peek())
end)
```

### Custom Equality

By default, `rawequal` checks if the value changed. Provide a custom comparator for tables:

```lua
local data = scope:Value({ coins = 0 }, {
    Equals = function(a, b)
        return a.coins == b.coins
    end,
})

data:Set({ coins = 0 })   -- no update (equal)
data:Set({ coins = 10 })  -- triggers update
```

### Changed Signal

Every Value has a `Changed` signal that fires `(newValue, oldValue)`:

```lua
health.Changed:Connect(function(newVal, oldVal)
    print("Health went from", oldVal, "to", newVal)
end)
```

## Computed

A derived value that auto-recomputes when dependencies change.

```lua
local health = scope:Value(100)
local maxHealth = scope:Value(200)

local percent = scope:Computed(function()
    return health:Get() / maxHealth:Get()
end)

print(percent:Get())  -- 0.5

health:Set(50)
print(percent:Get())  -- 0.25 (auto-updated)
```

### Chaining

Computeds can depend on other Computeds:

```lua
local a = scope:Value(1)
local b = scope:Computed(function() return a:Get() * 2 end)
local c = scope:Computed(function() return b:Get() + 10 end)

print(c:Get())  -- 12
a:Set(5)
print(c:Get())  -- 20
```

### Error Handling

If the function throws, the error is captured and the Computed stays subscribed for auto-recovery:

```lua
local risky = scope:Computed(function()
    local val = data:Get()
    if val == nil then error("No data!") end
    return val * 2
end)

risky:HasError()   -- true if last eval errored
risky:GetError()   -- "No data!"
risky:Retry()      -- manually re-evaluate
```

:::warning
Computed functions **must be synchronous**. No `task.wait()` or yields allowed.
:::

:::warning
Circular dependencies are detected and warned about. The Computed keeps its stale value.
:::

## Watch

Runs a side-effect whenever dependencies change. Runs immediately on creation.

```lua
local health = scope:Value(100)

scope:Watch(function()
    print("Health is now:", health:Get())
end)
-- prints "Health is now: 100" immediately

health:Set(50)
-- prints "Health is now: 50"
```

### Cleanup Functions

Return a function from Watch and it runs before each re-run and on destroy:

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

## Effect

Alias for `Watch`. Use whichever name fits better:

```lua
scope:Effect(function()
    local speed = walkSpeed:Get()
    humanoid.WalkSpeed = speed

    return function()
        humanoid.WalkSpeed = 16
    end
end)
```

## Derive

Shorthand for a Computed from a single Value:

```lua
local health = scope:Value(100)

-- These are equivalent:
local doubled = scope:Derive(health, function(v) return v * 2 end)
local doubled = scope:Computed(function() return health:Get() * 2 end)
```

## Batch

Group multiple `Set()` calls so Computeds only re-evaluate once:

```lua
local x = scope:Value(0)
local y = scope:Value(0)

local sum = scope:Computed(function()
    return x:Get() + y:Get()
end)

-- Without batch: sum re-evaluates TWICE
x:Set(10)
y:Set(20)

-- With batch: sum re-evaluates ONCE
scope:Batch(function()
    x:Set(10)
    y:Set(20)
end)
```

:::tip
Batches are nesting-safe. Only the outermost batch flushes. Listener notifications are deduplicated across all changed Values.
:::

## Ref (Non-Reactive)

A simple mutable container. No reactivity. Set to `nil` on cleanup:

```lua
local ref = scope:Ref(nil)
ref.Value = someExpensiveObject

print(ref.Value)
-- On scope:Destroy(), ref.Value becomes nil
```

## How Dependency Tracking Works

1. When a `Computed` or `Watch` evaluates, it sets a global tracker
2. Any `:Get()` call during that evaluation registers as a dependency
3. After evaluation, subscriptions are created for all captured dependencies
4. When any dependency changes, re-evaluation happens (re-capturing deps)

This means:
- **Conditional dependencies work** - if a branch isn't taken, those Values aren't tracked
- **Dynamic dependencies work** - deps change as the computation changes
- **`:Peek()` bypasses tracking** - reads without creating a dependency

### Propagation Order

1. Synchronous internal propagation runs first (Computed values update immediately)
2. User-facing `Changed` signals fire after
3. Computed values are always consistent when read

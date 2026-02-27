---
sidebar_position: 3
---

# Value

A reactive observable wrapper around any Luau value. Part of the ScopePlus reactive state system.

Values are the foundation of the reactive system. When read inside a `Computed` or `Watch`, they automatically register as dependencies.

## Creating a Value

Always create Values through a Scope:

```lua
local health = scope:Value(100)
local name = scope:Value("Player1")
local data = scope:Value({}, { Equals = deepEqual })
```

---

## Methods

### `Get`

```lua
Value:Get() -> any
```

Returns the current value. **Registers as a dependency** when called inside a `Computed` or `Watch` evaluation.

```lua
local hp = health:Get()  -- 100
```

---

### `Peek`

```lua
Value:Peek() -> any
```

Returns the current value **without registering** as a dependency. Use this when you need to read a value without creating a reactive relationship.

```lua
scope:Watch(function()
    -- This Watch depends on `name` but NOT `health`
    print(name:Get(), "has", health:Peek(), "HP")
end)
```

---

### `Set`

```lua
Value:Set(newValue: any) -> ()
```

Updates the stored value. If the new value is different from the old value (per the equality function), triggers:

1. **Synchronous internal propagation** - all subscribed Computeds/Watches re-evaluate immediately
2. **Changed signal** - fires `(newValue, oldValue)` for user-facing listeners

If the value is equal (per the equality function), the call is a no-op.

```lua
health:Set(75)
```

**During a Batch:** the update is deferred. The value is stored internally but notifications don't fire until the batch ends.

---

### `Destroy`

```lua
Value:Destroy() -> ()
```

Clears all internal listeners and destroys the Changed signal. Called automatically when the owning scope cleans up.

---

## Properties

### `Changed`

```lua
Value.Changed: Signal  -- fires (newValue: any, oldValue: any)
```

A SignalPlus signal that fires after the value changes. The signal fires **after** synchronous propagation (Computeds are already updated when this fires).

```lua
health.Changed:Connect(function(newVal, oldVal)
    print("Health:", oldVal, "->", newVal)
end)
```

---

## Custom Equality

By default, `rawequal` is used to compare values. For tables or complex types, provide a custom equality function:

```lua
local inventory = scope:Value({ coins = 0, gems = 0 }, {
    Equals = function(a, b)
        return a.coins == b.coins and a.gems == b.gems
    end,
})

-- This won't trigger an update (same content)
inventory:Set({ coins = 0, gems = 0 })

-- This will trigger an update
inventory:Set({ coins = 10, gems = 0 })
```

---

## Batch Behavior

When `Value:Set()` is called inside a `scope:Batch()`:

1. The new value is stored in a pending buffer
2. No listeners are notified
3. When the outermost batch ends, all pending values are applied at once
4. Listeners are deduplicated, so a Computed depending on multiple batched Values is notified only once
5. Changed signals fire after all synchronous propagation completes

```lua
scope:Batch(function()
    x:Set(10)  -- deferred
    y:Set(20)  -- deferred
end)
-- Now both values update, and any Computed depending on both re-evaluates once
```

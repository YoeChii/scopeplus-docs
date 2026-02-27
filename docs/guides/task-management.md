---
sidebar_position: 1
---

# Task Management

How ScopePlus manages the lifecycle of your game objects.

## What is a Task?

A **task** is anything that needs cleanup:

- `RBXScriptConnection` - signal connections
- `Instance` - Parts, Models, GUIs, etc.
- `thread` - coroutines from `task.spawn`, `task.delay`, etc.
- `function` - cleanup callbacks
- Any table with `:Destroy()`, `:Disconnect()`, `:Cancel()`, `:DoCleaning()`, or `:Cleanup()`

## Adding Tasks

### Basic Add

```lua
local scope = ScopePlus.new()

-- Connections
local conn = workspace.ChildAdded:Connect(function(child)
    print("New child:", child.Name)
end)
scope:Add(conn)

-- Instances
local part = Instance.new("Part")
part.Parent = workspace
scope:Add(part)

-- Cleanup functions
scope:Add(function()
    print("Scope is cleaning up!")
end)

-- Running threads
local thread = task.spawn(function()
    while true do
        task.wait(1)
        print("tick")
    end
end)
scope:Add(thread)
```

### Named Tasks

Named tasks can be replaced, retrieved, and removed by name:

```lua
scope:Add(tween1, "ActiveTween")       -- store with name
scope:Add(tween2, "ActiveTween")       -- cleans tween1, stores tween2

scope:Has("ActiveTween")               -- true
scope:Get("ActiveTween")               -- returns tween2
scope:Remove("ActiveTween")            -- cleans and removes
scope:RemoveNoClean("ActiveTween")     -- removes without cleaning (you take ownership)
```

:::info
Re-adding a named task immediately cleans the old one. Great for things like "current tween" where only one should be active.
:::

### Custom Cleanup Methods

Override the auto-detected cleanup with the third argument:

```lua
scope:Add(myObject, nil, "Release")  -- calls myObject:Release() on cleanup
scope:Add(myCallable, nil, true)     -- calls myCallable() on cleanup
```

### Add Many

```lua
scope:AddMany(conn1, conn2, part1, part2, cleanupFn)
```

## Connection Shorthands

Connect signals without manually adding the connection:

```lua
-- These two are the same:
scope:Add(signal:Connect(fn))
scope:Connect(signal, fn)

-- One-time connection
scope:Once(player.CharacterAdded, function(character)
    print("First character:", character.Name)
end)

-- Connect by string event name
scope:OnEvent(part, "Touched", function(hit)
    print(hit.Name)
end)
```

## Thread Shorthands

Spawn managed threads that are auto-cancelled on cleanup:

```lua
scope:Spawn(function()
    print("runs immediately")
end)

scope:Delay(3, function()
    print("3 seconds later")
end)

scope:Defer(function()
    print("next resumption cycle")
end)

scope:Interval(1, function()
    print("every second")
end)
```

## Instance Helpers

Create and manage instances and tweens:

```lua
-- Create with properties (Parent is set last)
local part = scope:New("Part", {
    Size = Vector3.new(4, 1, 4),
    Color = Color3.new(1, 0, 0),
    Anchored = true,
    Parent = workspace,
})

-- Clone a template
local clone = scope:Clone(template, workspace, "MyClone")

-- Create, play, and track a tween
scope:Tween(part, TweenInfo.new(1), { Transparency = 1 })

-- Named tween (replaces previous one with same name)
scope:Tween(part, TweenInfo.new(0.5), { Position = pos }, "MoveTween")
```

## Observation

Watch for property, attribute, and hierarchy changes:

```lua
-- Property changes
scope:OnProperty(part, "Color", function(newColor)
    print("Color changed to", newColor)
end)

-- Attribute changes
scope:OnAttribute(part, "Health", function(newHealth)
    print("Health is now", newHealth)
end)

-- Child added (true = also process existing children)
scope:OnChildAdded(model, function(child)
    print("Child added:", child.Name)
end, true)

scope:OnChildRemoved(model, function(child)
    print("Child removed:", child.Name)
end)

-- Descendants work the same way
scope:OnDescendantAdded(model, function(desc)
    print("Descendant added:", desc.Name)
end, true)

scope:OnDescendantRemoved(model, function(desc)
    print("Descendant removed:", desc.Name)
end)
```

## Clean vs Destroy

### `Clean()` - Reusable

Cleans all tasks but keeps the scope alive. You can add new tasks after.

```lua
scope:Add(part1)
scope:Add(conn1)

scope:Clean()     -- part1 destroyed, conn1 disconnected
scope:Add(part2)  -- still works
```

### `Destroy()` - Permanent

Cleans all tasks and permanently kills the scope.

```lua
scope:Destroy()
scope:Add(part)  -- ERROR: Cannot use a destroyed Scope
```

:::note
Tasks are cleaned in **LIFO order** (last added, first cleaned). Dependencies added later get cleaned before the things they depend on.
:::

## Lifecycle Links

Auto-destroy a scope based on game events:

```lua
scope:LinkToInstance(part)                    -- destroyed when part is destroyed
scope:LinkToPlayer(player)                    -- destroyed when player leaves
scope:LinkToAttribute(instance, "Dead", true) -- destroyed when Dead == true
scope:LinkToAttribute(instance, "Phase")      -- destroyed on any Phase change
```

## Locking

Prevent accidental modifications:

```lua
scope:Lock()
scope:Add(part)     -- ERROR: Scope is locked
scope:Remove("x")   -- ERROR: Scope is locked

scope:Unlock()
scope:Add(part)     -- works again
scope:IsLocked()    -- false
```

## Lifecycle Signals

React to scope events. These are lazily created (zero cost if never used):

```lua
scope:GetOnTaskAdded():Connect(function(task)
    print("Task added:", typeof(task))
end)

scope:GetOnCleaned():Connect(function()
    print("Scope was cleaned")
end)

scope:GetOnDestroyed():Connect(function()
    print("Scope is being destroyed")
end)
```

## Debugging

### Per-Scope

```lua
scope:SetDebug(true)  -- logs Add, Remove, Clean, Destroy

local info = scope:Explain()
--[[
{
    Alive = true,
    Cleaning = false,
    Debug = true,
    Label = "MyScope",
    Locked = false,
    TaskCount = 5,
    NamedTasks = {"ActiveTween", "MainPart"},
    TasksByType = {Instance = 2, RBXScriptConnection = 3},
    ChildScopes = 1,
}
]]
```

### Global

```lua
ScopePlus.setDebugMode(true)

for _, info in ScopePlus.getActiveScopes() do
    print(info.label, info.taskCount, info.alive)
end

print("Active scopes:", ScopePlus.getActiveScopeCount())
```

:::warning
Disable global debug mode in production with `ScopePlus.setDebugMode(false)`.
:::

---
sidebar_position: 1
slug: /intro
---

# Getting Started

**ScopePlus** is an advanced lifecycle and resource management module for Roblox, created by [**YoéChii**](https://www.roblox.com/users/114932807/profile). It gives you a dead-simple API for managing connections, instances, threads, tweens, reactive state, timers, promises, and more, with automatic cleanup.

## What is a Scope?

A **Scope** is a container that tracks "tasks" (connections, instances, threads, tweens, functions, etc.) and cleans them all up when you call `:Clean()` or `:Destroy()`. Think of it as a universal cleanup manager that figures out how to clean up each type of object for you.

```lua
local ScopePlus = require(game.ReplicatedStorage.Modules.ScopePlus)

local scope = ScopePlus.new("MyFeature")

-- ScopePlus auto-detects cleanup for anything you add
local part = scope:New("Part", { Parent = workspace })
scope:Connect(part.Touched, function(hit)
    print(hit.Name, "touched the part!")
end)

-- One call cleans everything
scope:Destroy()
-- part is destroyed, connection is disconnected
```

## Installation

Require it directly:

```lua
local ScopePlus = require(game.ReplicatedStorage.Modules.ScopePlus)
```

Or through ServiceProviderPlus:

```lua
local SP = require(game.ReplicatedStorage.ServiceProviderPlus)
local Scope = SP.Scope
```

## Quick Example

A typical player lifecycle pattern:

```lua
local ScopePlus = require(game.ReplicatedStorage.Modules.ScopePlus)
local Players = game:GetService("Players")

Players.PlayerAdded:Connect(function(player)
    local scope = ScopePlus.new("Player:" .. player.Name)

    -- Auto-destroy when player leaves
    scope:LinkToPlayer(player)

    -- Track their character
    scope:OnEvent(player, "CharacterAdded", function(character)
        local charScope = scope:Scope() -- child scope, cleaned with parent
        charScope:LinkToInstance(character)

        local humanoid = character:WaitForChild("Humanoid")
        charScope:Connect(humanoid.Died, function()
            print(player.Name, "died!")
        end)
    end)

    -- Reactive health display
    local health = scope:Value(100)
    scope:Watch(function()
        print(player.Name, "health:", health:Get())
    end)
end)
```

## What Can a Scope Track?

ScopePlus auto-detects cleanup for these types:

| Type | Cleanup Method |
|------|---------------|
| `RBXScriptConnection` | `:Disconnect()` |
| `Instance` | `:Destroy()` |
| `thread` | `task.cancel()` |
| `function` | Calls the function |
| Table with `:Disconnect()` | `:Disconnect()` |
| Table with `:Destroy()` | `:Destroy()` |
| Table with `:Cancel()` | `:Cancel()` |
| Table with `:DoCleaning()` | `:DoCleaning()` |
| Table with `:Cleanup()` | `:Cleanup()` |

:::tip
For tables, cleanup methods are checked in priority order: `Disconnect` > `Destroy` > `Cancel` > `DoCleaning` > `Cleanup`. The first one found is used.
:::

## Core Concepts

### Named Tasks

Give tasks a name so you can replace, retrieve, or remove them:

```lua
scope:Add(tween1, "ActiveTween")
scope:Add(tween2, "ActiveTween")  -- cleans tween1, replaces with tween2

scope:Get("ActiveTween")     -- returns tween2
scope:Has("ActiveTween")     -- true
scope:Remove("ActiveTween")  -- cleans and removes tween2
```

### Child Scopes

Create scopes that auto-destroy with their parent:

```lua
local parent = ScopePlus.new("Parent")
local child = parent:Scope()

parent:Destroy()  -- also destroys child and all its tasks
```

### Lifecycle Links

Tie a scope's lifetime to a game object:

```lua
scope:LinkToInstance(part)                     -- destroy when part is destroyed
scope:LinkToPlayer(player)                     -- destroy when player leaves
scope:LinkToAttribute(inst, "Dead", true)      -- destroy when Dead == true
```

## Next Steps

- [Task Management Guide](/docs/guides/task-management) - Adding, naming, and cleaning tasks
- [Reactive State Guide](/docs/guides/reactive-state) - Value, Computed, Watch, and Batch
- [Collection Tracking Guide](/docs/guides/collection-tracking) - Track tagged instances
- [Scope API Reference](/docs/api/scope) - Full API documentation

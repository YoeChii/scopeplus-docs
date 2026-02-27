---
sidebar_position: 3
---

# Collection Tracking

Track instances by **CollectionService tags** with automatic per-instance lifecycle management.

## TrackTag

```lua
local scope = ScopePlus.new("EnemySystem")

scope:TrackTag("Enemy", function(enemy)
    -- Called for each tagged instance (existing + future)
    local childScope = ScopePlus.new("Enemy:" .. enemy.Name)
    childScope:LinkToInstance(enemy)

    childScope:Connect(enemy.Humanoid.Died, function()
        print(enemy.Name, "defeated!")
    end)

    return childScope  -- auto-cleaned when tag removed
end, function(enemy)
    -- Optional: called when tag is removed
    print("Enemy removed:", enemy.Name)
end)
```

## How It Works

1. **Processes existing** tagged instances immediately via `task.spawn`
2. **Watches future** tag changes via `CollectionService` signals
3. **Per-instance cleanup** - if `onAdded` returns a task, it is stored and cleaned when the tag is removed or the scope is destroyed
4. **Master cleanup** - when the tracking scope is destroyed, all per-instance cleanups fire

## What You Can Return

The `onAdded` callback can return any valid ScopePlus task:

```lua
-- Return a scope (most common)
scope:TrackTag("NPC", function(npc)
    local npcScope = ScopePlus.new()
    npcScope:LinkToInstance(npc)
    -- setup NPC behavior...
    return npcScope
end)

-- Return a connection
scope:TrackTag("Glow", function(part)
    return game:GetService("RunService").Heartbeat:Connect(function()
        part.Color = Color3.fromHSV(os.clock() % 1, 1, 1)
    end)
end)

-- Return a cleanup function
scope:TrackTag("Temp", function(instance)
    local data = setupData(instance)
    return function()
        cleanupData(data)
    end
end)

-- Return nothing
scope:TrackTag("Log", function(instance)
    print("Tagged:", instance:GetFullName())
end)
```

## Full Example: Pickup System

```lua
local ScopePlus = require(game.ReplicatedStorage.Modules.ScopePlus)

local scope = ScopePlus.new("PickupSystem")

scope:TrackTag("Pickup", function(pickup)
    local s = ScopePlus.new("Pickup:" .. pickup.Name)
    s:LinkToInstance(pickup)

    -- Bobbing animation
    local originalY = pickup.Position.Y
    s:Interval(0.05, function()
        pickup.Position = Vector3.new(
            pickup.Position.X,
            originalY + math.sin(os.clock() * 3) * 0.5,
            pickup.Position.Z
        )
    end)

    -- Touch detection
    s:Connect(pickup.Touched, function(hit)
        local player = game.Players:GetPlayerFromCharacter(hit.Parent)
        if player then
            pickup:Destroy()
        end
    end)

    return s
end)

-- One call cleans everything: all per-instance scopes, connections, threads
scope:Destroy()
```

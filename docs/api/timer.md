---
sidebar_position: 6
---

# Timer

Pausable timer with elapsed/remaining tracking, optional repeating mode, and a `Completed` signal. Part of ScopePlus's utility system.

## Creating a Timer

Always create Timers through a Scope:

```lua
-- Basic one-shot timer
local timer = scope:Timer(5, function()
    print("5 seconds elapsed!")
end)

-- Repeating timer
local ticker = scope:Timer(1, function()
    print("Tick!")
end, { Repeating = true })

-- Repeating with max iterations
local limited = scope:Timer(0.5, function()
    print("Pulse!")
end, { Repeating = true, MaxIterations = 10 })

-- Start paused
local paused = scope:Timer(3, function()
    print("Ready!")
end, { StartPaused = true })
```

---

## Configuration

| Field | Type | Default | Description |
|-------|------|---------|-------------|
| `Repeating` | `boolean?` | `false` | Restart the timer after each completion |
| `StartPaused` | `boolean?` | `false` | Create the timer in a paused state (call `:Resume()` to start) |
| `MaxIterations` | `number?` | `nil` (infinite) | Auto-complete after this many iterations (repeating only) |

---

## Methods

### `Pause`

```lua
Timer:Pause() -> ()
```

Pauses the timer, preserving elapsed time. No-op if not currently running.

```lua
timer:Pause()
```

---

### `Resume`

```lua
Timer:Resume() -> ()
```

Resumes a paused timer from where it left off. No-op if not paused.

```lua
timer:Resume()
```

---

### `Restart`

```lua
Timer:Restart() -> ()
```

Resets elapsed time to 0 and iteration count to 0, then starts running. No-op if cancelled.

```lua
timer:Restart()
```

---

### `Cancel`

```lua
Timer:Cancel() -> ()
```

Permanently stops the timer. It cannot be resumed or restarted after cancelling.

```lua
timer:Cancel()
```

---

### `GetElapsed`

```lua
Timer:GetElapsed() -> number
```

Returns the elapsed time in seconds. Accounts for the current running segment if the timer is active.

```lua
print("Elapsed:", timer:GetElapsed(), "seconds")
```

---

### `GetRemaining`

```lua
Timer:GetRemaining() -> number
```

Returns the remaining time in seconds (always >= 0).

```lua
print("Remaining:", timer:GetRemaining(), "seconds")
```

---

### `GetStatus`

```lua
Timer:GetStatus() -> "Running" | "Paused" | "Completed" | "Cancelled"
```

Returns the current status of the timer.

```lua
if timer:GetStatus() == "Running" then
    timer:Pause()
end
```

---

### `Destroy`

```lua
Timer:Destroy() -> ()
```

Cancels the timer and destroys the `Completed` signal. Called automatically when the owning scope cleans up.

---

## Properties

### `Completed`

```lua
Timer.Completed: Signal
```

A SignalPlus signal that fires each time the timer completes a cycle.

```lua
timer.Completed:Connect(function()
    print("Timer completed!")
end)
```

For repeating timers, this fires on each iteration.

---

## Status Lifecycle

```
Created
  ├─ StartPaused=false → Running
  │    ├─ :Pause() → Paused
  │    │    └─ :Resume() → Running
  │    ├─ duration elapsed → Completed
  │    │    ├─ Repeating=true → Running (resets)
  │    │    └─ Repeating=false → stays Completed
  │    └─ :Cancel() → Cancelled (permanent)
  └─ StartPaused=true → Paused
       └─ :Resume() → Running
```

---

## Example: Countdown UI

```lua
local timeLeft = scope:Value(30)

local countdown = scope:Timer(1, function()
    timeLeft:Set(timeLeft:Peek() - 1)
    if timeLeft:Peek() <= 0 then
        print("Time's up!")
    end
end, { Repeating = true, MaxIterations = 30 })

scope:Watch(function()
    textLabel.Text = timeLeft:Get() .. "s"
end)
```

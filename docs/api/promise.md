---
sidebar_position: 7
---

# Promise

A lightweight, cancellation-aware Promise implementation built for ScopePlus. No external dependencies.

## Creating a Promise

Through a Scope (auto-cancelled on cleanup):

```lua
scope:Promise(function(resolve, reject, onCancel)
    local thread = task.delay(3, function()
        resolve("done")
    end)
    onCancel(function()
        task.cancel(thread)
    end)
end):Then(function(result)
    print(result)  -- "done"
end)
```

Or directly via the Promise module:

```lua
local Promise = ScopePlus.Promise
-- or
local Promise = require(game.ReplicatedStorage.Modules.ScopePlus.Promise)
```

---

## Constructor

### `Promise.new`

```lua
Promise.new(executor: (resolve, reject, onCancel) -> ()) -> Promise
```

Creates a new Promise. The executor receives three functions:

| Parameter | Type | Description |
|-----------|------|-------------|
| `resolve` | `(value: any) -> ()` | Settle the promise as Resolved |
| `reject` | `(reason: any) -> ()` | Settle the promise as Rejected |
| `onCancel` | `(fn: () -> ()) -> ()` | Register a cancellation callback |

The executor runs asynchronously. If it throws, the promise is automatically rejected.

```lua
local promise = Promise.new(function(resolve, reject, onCancel)
    local thread = task.delay(5, function()
        resolve("hello")
    end)
    onCancel(function()
        task.cancel(thread)
    end)
end)
```

---

## Instance Methods

### `Then`

```lua
Promise:Then(onResolve: ((any) -> any)?, onReject: ((any) -> any)?) -> Promise
```

Chains handlers. Returns a new Promise that resolves/rejects based on the handler's return value. If a handler returns a Promise, it is automatically unwrapped.

```lua
promise
    :Then(function(value)
        return value .. " world"
    end)
    :Then(function(value)
        print(value)  -- "hello world"
    end)
```

---

### `Catch`

```lua
Promise:Catch(onReject: (any) -> any?) -> Promise
```

Shorthand for `:Then(nil, onReject)`. Handles rejections.

```lua
promise:Catch(function(err)
    warn("Failed:", err)
end)
```

---

### `Finally`

```lua
Promise:Finally(fn: () -> ()) -> Promise
```

Runs `fn` regardless of whether the promise resolved or rejected. The original value/error passes through.

```lua
promise:Finally(function()
    print("Cleanup!")
end)
```

---

### `Timeout`

```lua
Promise:Timeout(seconds: number, message: string?) -> Promise
```

Returns a new Promise that rejects if the original doesn't settle within `seconds`. Uses `Promise.race` internally.

```lua
fetchData():Timeout(5, "Data fetch timed out")
```

---

### `Cancel`

```lua
Promise:Cancel() -> ()
```

Cancels the promise. Runs the `onCancel` callback if registered. Propagates cancellation to child promises.

```lua
promise:Cancel()
```

---

### `Await`

```lua
Promise:Await() -> (boolean, any)
```

**Yields** the current thread until the promise settles. Returns `(success, value)`.

```lua
local ok, result = promise:Await()
if ok then
    print("Got:", result)
else
    warn("Error:", result)
end
```

:::warning
`Await` yields the calling thread. Do not call it inside `Computed` or `Watch` functions.
:::

---

### `Status`

```lua
Promise:Status() -> "Pending" | "Resolved" | "Rejected" | "Cancelled"
```

Returns the current status.

```lua
if promise:Status() == "Pending" then
    print("Still waiting...")
end
```

---

### `Destroy`

```lua
Promise:Destroy() -> ()
```

Alias for `Cancel()`. Provides ScopePlus auto-cleanup compatibility.

---

## Static Constructors

### `Promise.resolve`

```lua
Promise.resolve(value: any) -> Promise
```

Creates an already-resolved Promise.

```lua
local p = Promise.resolve(42)
```

---

### `Promise.reject`

```lua
Promise.reject(reason: any) -> Promise
```

Creates an already-rejected Promise.

```lua
local p = Promise.reject("Something went wrong")
```

---

### `Promise.all`

```lua
Promise.all(promises: { Promise }) -> Promise
```

Resolves when **all** promises resolve. Rejects immediately if any rejects. The resolved value is an array of results in order.

```lua
Promise.all({
    fetchUserData(userId),
    fetchInventory(userId),
    fetchStats(userId),
}):Then(function(results)
    local userData, inventory, stats = results[1], results[2], results[3]
end)
```

---

### `Promise.allSettled`

```lua
Promise.allSettled(promises: { Promise }) -> Promise
```

Waits for **all** promises to settle (resolve or reject). Never rejects. Returns an array of `{ status, value/reason }`.

```lua
Promise.allSettled({ p1, p2, p3 }):Then(function(results)
    for _, r in results do
        if r.status == "Resolved" then
            print("Got:", r.value)
        else
            print("Failed:", r.reason)
        end
    end
end)
```

---

### `Promise.race`

```lua
Promise.race(promises: { Promise }) -> Promise
```

Settles with the **first** promise to settle (resolve or reject).

```lua
Promise.race({
    fetchFromPrimary(),
    fetchFromBackup(),
}):Then(function(result)
    print("Fastest response:", result)
end)
```

---

### `Promise.any`

```lua
Promise.any(promises: { Promise }) -> Promise
```

Resolves with the **first** promise to resolve. Only rejects if ALL promises reject (with an array of errors).

```lua
Promise.any({
    tryServerA(),
    tryServerB(),
}):Then(function(result)
    print("At least one succeeded:", result)
end)
```

---

### `Promise.delay`

```lua
Promise.delay(seconds: number) -> Promise
```

Resolves after `seconds`. Cancellable.

```lua
Promise.delay(2):Then(function()
    print("2 seconds later")
end)
```

---

### `Promise.try`

```lua
Promise.try(fn: (...any) -> any, ...any) -> Promise
```

Wraps a `pcall` in a Promise. If the function succeeds, resolves with the return value. If it throws, rejects with the error.

```lua
Promise.try(function()
    return tonumber("abc") or error("Not a number")
end):Catch(function(err)
    warn(err)
end)
```

---

### `Promise.retry`

```lua
Promise.retry(fn: (...any) -> any, maxAttempts: number, delaySeconds: number?) -> Promise
```

Retries `fn` up to `maxAttempts` times. Optionally waits `delaySeconds` between attempts.

```lua
Promise.retry(function()
    return fetchDataFromAPI()
end, 3, 1):Then(function(data)
    print("Got data after retries:", data)
end)
```

---

### `Promise.fromEvent`

```lua
Promise.fromEvent(signal: RBXScriptSignal, filter: ((...any) -> boolean)?) -> Promise
```

Resolves on the next signal fire. Optionally filters with a predicate.

```lua
-- Wait for a specific player
Promise.fromEvent(Players.PlayerAdded, function(player)
    return player.Name == "TargetPlayer"
end):Then(function(player)
    print("Target player joined!")
end)
```

---

### `Promise.map`

```lua
Promise.map(items: { any }, fn: (item: any, index: number) -> any) -> Promise
```

Maps items to Promises in **parallel**. Resolves when all complete (via `Promise.all`).

```lua
Promise.map(userIds, function(id, i)
    return fetchUser(id)
end):Then(function(users)
    -- all users fetched
end)
```

---

### `Promise.each`

```lua
Promise.each(items: { any }, fn: (item: any, index: number) -> any) -> Promise
```

Processes items **sequentially**. Each item waits for the previous to complete.

```lua
Promise.each(tasks, function(taskData, i)
    return processTask(taskData)
end):Then(function(results)
    print("All tasks processed in order")
end)
```

---

### `Promise.waterfall`

```lua
Promise.waterfall(fns: { (any) -> any }) -> Promise
```

Chains functions sequentially, passing each result to the next.

```lua
Promise.waterfall({
    function() return fetchConfig() end,
    function(config) return initialize(config) end,
    function(app) return app:Start() end,
}):Then(function(result)
    print("Started!")
end)
```

---

### `Promise.is`

```lua
Promise.is(object: any) -> boolean
```

Returns `true` if the object is a PromisePlus instance.

```lua
if Promise.is(maybePromise) then
    maybePromise:Cancel()
end
```

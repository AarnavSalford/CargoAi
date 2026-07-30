# Core Development Principles

## DRY (Don't Repeat Yourself)

- Avoid duplicating logic or constants across modules.
- Refactor common algorithms into reusable utilities or traits.
- _Caveat:_ Avoid premature abstraction. Ensure you have at least 2–3 distinct instances of repetition before extracting logic.

## KISS (Keep It Simple, Stupid)

- Choose clear, straightforward implementations over clever, complex code.
- Avoid over-architecting solutions for speculative future requirements.
- Use explicit control flow and descriptive naming so that the code is self-documenting.

## YAGNI (You Aren't Gonna Need It)

- Focus on implementing features that are currently required.
- Do not add features or extensibility hooks based on "what might be needed later."
- Keep the codebase lean to minimize maintenance and testing overhead.

## SOLID Principles

- **Single Responsibility (SRP):** A module, struct, or function should have one, and only one, reason to change.
- **Open/Closed (OCP):** Software entities should be open for extension, but closed for modification (e.g., using Rust traits or polymorphism).
- **Liskov Substitution (LSP):** Subtypes / trait implementations must be completely substitutable for their base types/traits without altering correctness.
- **Interface Segregation (ISP):** Clients should not be forced to depend on interfaces (or trait methods) they do not use. Prefer small, focused traits.
- **Dependency Inversion (DIP):** Depend on abstractions (traits) rather than concrete implementations to enable loose coupling and easier mocking.

---

# General Coding Practices

## Error Handling

- **Operational vs. Programming Errors:** Operational errors (e.g., missing file, network failure) should be handled gracefully, whereas programming errors (e.g., array out of bounds) should fail fast.
- **Validate at Boundaries:** Validate all incoming payloads (e.g., IPC commands, HTTP requests) immediately upon entry.
- **Never Ignore Failures:** Never catch an error or exception just to discard it. Log, wrap, or propagate it.

## Function Design

- **Single Responsibility:** A function should perform exactly one task.
- **Length Constraint:** Keep functions concise (ideally under 50 lines). If a function grows larger, extract nested logic.
- **Parameter Limit:** Limit parameters to 3–4. If more parameters are needed, group them into a configuration object or struct.
- **Names with Verbs:** Use active verbs in function names (e.g., `calculate_totals`, `fetch_user`).

---

# Rust Best Practices

## Ownership & Memory Management

- **Prefer References over Clones:** Avoid calls to `.clone()` to bypass compiler ownership rules. Use borrowed types like `&str` instead of `String`, or `&[T]` instead of `Vec<T>`, in function signatures unless ownership is required.
- **Minimize Smart Pointers:** Use reference counters (`Rc`, `Arc`) and interior mutability (`RefCell`, `Mutex`) only when single-threaded or multi-threaded shared ownership is strictly necessary.
- **Newtype Pattern:** Use custom tuple structs (e.g., `struct UserId(String);`) to prevent mixing up distinct IDs of the same underlying type (e.g., `UserId` vs. `ProjectId`).

## Idiomatic Error Handling

- **Avoid Panics in Production:** Do not use `.unwrap()` or `.expect()` in non-test production code. Instead, return a `Result<T, E>` and propagate using the `?` operator.
- **Utilize Error Helper Crates:**
  - For libraries/submodules, use `thiserror` to define structured, strongly-typed custom error enums.
  - For application binaries (the top-level CLI or daemon), use `anyhow` for simple error chaining and propagation.
- **Tauri IPC Safety:** Tauri commands returning errors must convert them into a type that implements `serde::Serialize` (e.g., returning `Result<T, String>` or a serializable custom error enum).

### Rust Error Example

```rust
use thiserror::Error;

#[derive(Error, Debug)]
pub enum DatabaseError {
    #[error("connection failed: {0}")]
    ConnectionFailed(String),
    #[error("record not found for ID: {0}")]
    NotFound(u64),
}

// Example command returning a Result
pub fn get_user_data(user_id: u64) -> Result<String, DatabaseError> {
    if user_id == 0 {
        return Err(DatabaseError::NotFound(user_id));
    }
    Ok(format!("User data for ID: {}", user_id))
}
```

## Concurrency & Async

- **Do Not Block Async Runtimes:** CPU-heavy computations or blocking I/O must not be run directly inside async tasks on the main worker threads. Use `tokio::task::spawn_blocking` or standard threads (`std::thread`) for heavy processing.
- **Prefer Message Passing:** Use channels (`tokio::sync::mpsc`, `crossbeam`) for communication between threads instead of sharing mutable state protected by lock mechanisms (`Arc<Mutex<T>>`).
- **Minimize Lock Contention:** When using mutexes (`std::sync::Mutex` or `tokio::sync::Mutex`), keep the critical section as small as possible to avoid stalling threads.

## Tooling & Linting

- **Strict Formatting:** Run `cargo fmt` to enforce uniform code style.
- **Linter Checks:** Run `cargo clippy` and address all warnings. Configure clippy to deny warnings in CI (`#![deny(clippy::all)]`).
- **Compiler Warnings:** Treat all compiler warnings as errors during development to maintain code cleanliness.

---

# Frontend & TypeScript Best Practices

## TypeScript Strict Mode

- Keep `"strict": true` enabled in the typescript configuration.
- Avoid using the `any` type. Prefer specific type definitions, union types, generics, or `unknown` with runtime assertion checks.
- Explicitly define the return type of exported functions and public component signatures.
- Never build for typechecking, always do bun typecheck

## Tauri Integration

- **Strict Typing for Commands:** Declare TypeScript interfaces that mirror the fields returned by your Rust command handlers.
- **Safe IPC Calls:** Wrap Tauri `invoke` calls in try-catch blocks or design them to handle errors gracefully to avoid uncaught promise rejections on the frontend.

## Modularity & React Best Practices

- **Maximum Modularity:** Decompose large visual components into small, single-responsibility sub-components. Extract complex logic and sub-layouts (e.g. sidebar list, chat feed, input row, diff container) into standalone React components.
- **Props Typing:** Every React component must have a strictly typed TypeScript interface for its props.
- **Folder Structure:** Components should be housed in `src/components` or co-located files, keeping `src/App.tsx` clean and lightweight.
- **Code Minimization:** Write reusable components that take configuration objects or layout callbacks to do as much as possible with as little code as possible.

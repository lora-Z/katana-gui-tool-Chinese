//! Deterministic one-way rendering of a [`Project`] into `.kbd` text.

use std::fmt::Write as _;

use crate::model::{Action, Layer, Project};

/// Keys per row when laying out `defsrc` / `deflayer` bodies.
const KEYS_PER_ROW: usize = 12;
/// Cells longer than this are not used to compute the column width.
const MAX_COLUMN_WIDTH: usize = 12;

/// Render an action as a kanata action expression.
#[must_use]
pub fn render_action(action: &Action) -> String {
    match action {
        Action::Key { name, mods } => {
            let mut sorted = mods.clone();
            sorted.sort_unstable();
            sorted.dedup();
            let prefix: String = sorted.iter().map(|m| m.prefix()).collect();
            format!("{prefix}{name}")
        }
        Action::TapHold {
            tap,
            hold,
            tap_ms,
            hold_ms,
        } => format!(
            "(tap-hold {tap_ms} {hold_ms} {} {})",
            render_action(tap),
            render_action(hold)
        ),
        Action::LayerWhileHeld { layer } => format!("(layer-while-held {layer})"),
        Action::LayerSwitch { layer } => format!("(layer-switch {layer})"),
        Action::OneShot { action, timeout_ms } => {
            format!("(one-shot {timeout_ms} {})", render_action(action))
        }
        Action::Macro { steps } => {
            let body: Vec<String> = steps.iter().map(render_action).collect();
            format!("(macro {})", body.join(" "))
        }
        Action::Cmd { command } => {
            let trimmed = command.trim();
            // A command starting with a quoted program path is split into argv
            // and spawned directly: kanata's `cmd` is argv-based, so spaces in
            // the path survive without any shell-quoting hazards. Everything
            // else runs through the shell so terminal syntax (&&, pipes,
            // `start`) keeps working.
            if trimmed.starts_with('"') {
                if let Some(words) = split_shell_words(trimmed) {
                    let quoted: Vec<String> = words
                        .iter()
                        .map(|w| format!("\"{}\"", w.replace('\\', "\\\\").replace('"', "\\\"")))
                        .collect();
                    return format!("(cmd {})", quoted.join(" "));
                }
            }
            let (shell, flag) = if cfg!(windows) { ("cmd.exe", "/C") } else { ("sh", "-c") };
            let escaped = trimmed.replace('\\', "\\\\").replace('"', "\\\"");
            format!(r#"(cmd "{shell}" "{flag}" "{escaped}")"#)
        }
        Action::Alias { name } => format!("@{name}"),
        Action::Transparent => "_".into(),
        Action::NoOp => "XX".into(),
        Action::Raw { text } => text.clone(),
    }
}

/// Split a command line into words the way a terminal does: quotes group
/// characters and are removed. `None` when quotes are left unterminated.
fn split_shell_words(input: &str) -> Option<Vec<String>> {
    let mut words = Vec::new();
    let mut word = String::new();
    let mut in_quotes = false;
    let mut has_word = false;
    for c in input.chars() {
        match c {
            '"' => {
                in_quotes = !in_quotes;
                has_word = true;
            }
            ' ' | '\t' if !in_quotes => {
                if has_word || !word.is_empty() {
                    words.push(std::mem::take(&mut word));
                    has_word = false;
                }
            }
            _ => {
                word.push(c);
                has_word = true;
            }
        }
    }
    if in_quotes {
        return None;
    }
    if has_word || !word.is_empty() {
        words.push(word);
    }
    Some(words)
}

/// kanata refuses `cmd` actions unless `danger-enable-cmd yes` is in `defcfg`.
fn needs_cmd_enable(project: &Project) -> bool {    fn in_action(a: &Action) -> bool {
        match a {
            Action::Cmd { .. } => true,
            Action::TapHold { tap, hold, .. } => in_action(tap) || in_action(hold),
            Action::OneShot { action, .. } => in_action(action),
            Action::Macro { steps } => steps.iter().any(in_action),
            _ => false,
        }
    }
    project
        .layers
        .iter()
        .any(|l| l.map.values().any(in_action))
        || project.aliases.values().any(in_action)
}

fn write_rows(out: &mut String, cells: &[String]) {
    // Align short cells into columns; long expressions keep their own width.
    let width = cells
        .iter()
        .map(String::len)
        .filter(|&l| l <= MAX_COLUMN_WIDTH)
        .max()
        .unwrap_or(1);
    for row in cells.chunks(KEYS_PER_ROW) {
        out.push_str("  ");
        let line: Vec<String> = row.iter().map(|c| format!("{c:<width$}")).collect();
        out.push_str(line.join(" ").trim_end());
        out.push('\n');
    }
}

fn render_layer(out: &mut String, project: &Project, layer: &Layer) {
    let cells: Vec<String> = project
        .src
        .iter()
        .map(|k| layer.map.get(k).map_or_else(|| "_".into(), render_action))
        .collect();
    let _ = writeln!(out, "(deflayer {}", layer.name);
    write_rows(out, &cells);
    out.push_str(")\n");
}

/// Render the whole project. Output is stable for identical input, so it can
/// be snapshot-tested and diffed.
#[must_use]
pub fn render(project: &Project) -> String {
    let mut out = String::from(";; Generated by Kanata Studio. Edits here are overwritten.\n\n");

    out.push_str("(defcfg\n");
    for (k, v) in &project.defcfg {
        let _ = writeln!(out, "  {k} {v}");
    }
    if needs_cmd_enable(project) {
        let _ = writeln!(out, "  danger-enable-cmd yes");
    }
    out.push_str(")\n\n(defsrc\n");
    write_rows(&mut out, &project.src);
    out.push_str(")\n");

    if !project.aliases.is_empty() {
        out.push_str("\n(defalias\n");
        for (name, action) in &project.aliases {
            let _ = writeln!(out, "  {name} {}", render_action(action));
        }
        out.push_str(")\n");
    }

    for layer in &project.layers {
        out.push('\n');
        render_layer(&mut out, project, layer);
    }
    out
}

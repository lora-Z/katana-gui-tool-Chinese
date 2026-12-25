//! Frameless desktop popup that briefly shows the layer kanata switched to.

use std::sync::atomic::{AtomicU64, Ordering};
use std::sync::{Mutex, OnceLock};
use std::time::Duration;

use kanata_studio_runner::RunnerState;
use serde::{Deserialize, Serialize};
use tauri::{
    AppHandle, LogicalPosition, Manager, WebviewUrl, WebviewWindow, WebviewWindowBuilder, Wry,
};
use tauri_specta::Event as _;

use crate::AppState;

/// How long the popup stays visible.
const SHOW_DURATION: Duration = Duration::from_millis(500);
/// Popup size in logical pixels.
const SIZE: (f64, f64) = (320.0, 96.0);
/// Gap above the bottom edge of the screen, clear of the taskbar.
const BOTTOM_MARGIN: f64 = 56.0;

const WINDOW_LABEL: &str = "layer-toast";

/// Pushed to the popup window whenever a layer switch should be shown.
#[derive(Debug, Clone, Serialize, Deserialize, specta::Type, tauri_specta::Event)]
pub struct LayerToastMsg {
    pub layer: String,
}

struct Toast {
    /// Layer seen last, so only actual switches pop.
    last: Mutex<Option<String>>,
    /// Bumped on every show; the hide task only hides when no newer show happened.
    generation: AtomicU64,
}

static TOAST: OnceLock<Toast> = OnceLock::new();

/// An actual switch, not the first report after connecting: popping the base
/// layer at every app start and reconnect would just be noise.
fn layer_changed(prev: &Option<String>, next: &Option<String>) -> bool {
    prev.is_some() && next.is_some() && prev != next
}

/// Create the popup window, hidden until the first switch.
pub fn build(app: &AppHandle) -> tauri::Result<()> {
    let win = WebviewWindowBuilder::new(app, WINDOW_LABEL, WebviewUrl::App("layer-toast.html".into()))
        .inner_size(SIZE.0, SIZE.1)
        .decorations(false)
        .resizable(false)
        .maximizable(false)
        .minimizable(false)
        .skip_taskbar(true)
        .always_on_top(true)
        .shadow(false)
        .transparent(true)
        .visible(false)
        .focused(false)
        .build()?;
    let _ = win.set_ignore_cursor_events(true);
    let _ = TOAST.set(Toast { last: Mutex::new(None), generation: AtomicU64::new(0) });
    Ok(())
}

/// React to a runner state update. Cheap when nothing changed.
pub fn update(app: &AppHandle, s: &RunnerState) {
    let Some(toast) = TOAST.get() else { return };
    let enabled = app
        .state::<AppState>()
        .settings
        .lock()
        .map(|st| st.show_layer_toast)
        .unwrap_or(true);
    let mut last = toast.last.lock().unwrap_or_else(std::sync::PoisonError::into_inner);
    let changed = layer_changed(&last, &s.active_layer);
    let pop = enabled && changed;
    *last = s.active_layer.clone();
    drop(last);
    if pop {
        if let Some(layer) = &s.active_layer {
            show(app, layer);
        }
    }
}

fn show(app: &AppHandle, layer: &str) {
    let Some(toast) = TOAST.get() else { return };
    let Some(win) = app.get_webview_window(WINDOW_LABEL) else { return };
    let _ = LayerToastMsg { layer: layer.to_owned() }.emit(app);
    position(&win);
    let generation = toast.generation.fetch_add(1, Ordering::Relaxed) + 1;
    let _ = win.show();
    tauri::async_runtime::spawn(async move {
        tokio::time::sleep(SHOW_DURATION).await;
        if toast.generation.load(Ordering::Relaxed) == generation {
            let _ = win.hide();
        }
    });
}

/// Bottom-center of the primary monitor.
fn position(win: &WebviewWindow<Wry>) {
    let Ok(Some(monitor)) = win.primary_monitor() else { return };
    let mon = monitor.size().to_logical::<f64>(monitor.scale_factor());
    let pos = monitor.position();
    let (w, h) = SIZE;
    let _ = win.set_position(LogicalPosition::new(
        pos.x as f64 + (mon.width - w) / 2.0,
        pos.y as f64 + mon.height - h - BOTTOM_MARGIN,
    ));
}

#[cfg(test)]
mod tests {
    use super::layer_changed;

    #[test]
    fn pops_only_on_actual_switch() {
        let base = Some("base".to_owned());
        let nav = Some("nav".to_owned());
        assert!(layer_changed(&base, &nav));
        assert!(!layer_changed(&nav, &nav));
        // First report after connecting and losing the connection: no popup.
        assert!(!layer_changed(&None, &base));
        assert!(!layer_changed(&base, &None));
    }
}

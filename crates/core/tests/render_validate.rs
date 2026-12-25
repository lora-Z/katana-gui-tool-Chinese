use std::collections::HashMap;

use kanata_studio_core::{is_known_key, render, render_action, validate, Action, Mod, Project};

#[test]
fn starter_renders_stably() {
    insta::assert_snapshot!(render(&Project::starter()));
}

#[test]
fn starter_is_accepted_by_kanata_parser() {
    let text = render(&Project::starter());
    validate(&text, HashMap::new()).unwrap_or_else(|p| panic!("{p:#?}\n---\n{text}"));
}

#[test]
fn chord_modifiers_are_sorted_and_deduplicated() {
    let a = Action::Key {
        name: "tab".into(),
        mods: vec![Mod::Shift, Mod::Ctrl, Mod::Shift],
    };
    assert_eq!(render_action(&a), "C-S-tab");
}

#[test]
fn unknown_layer_reports_a_location() {
    let mut p = Project::starter();
    p.layers[0]
        .map
        .insert("a".into(), Action::LayerSwitch { layer: "missing".into() });
    let text = render(&p);
    let problem = validate(&text, HashMap::new()).expect_err("must fail");
    assert!(problem.line.is_some(), "{problem:#?}");
}

#[test]
fn mouse_buttons_are_known_keys() {
    for k in ["mlft", "mrgt", "mmid", "mbck", "mfwd", "mwu", "mwd"] {
        assert!(is_known_key(k), "{k}");
    }
    assert!(!is_known_key("definitely-not-a-key"));
}

#[test]
fn cmd_action_is_accepted_by_kanata_parser() {
    let mut p = Project::starter();
    p.layers[0].map.insert(
        "a".into(),
        Action::Cmd {
            command: r#""C:\Program Files\App\App.exe" runaction:00000000"#.into(),
        },
    );
    let text = render(&p);
    validate(&text, HashMap::new()).unwrap_or_else(|prob| panic!("{prob:#?}\n---\n{text}"));
    assert!(text.contains("danger-enable-cmd yes"), "{text}");
    // Quoted program paths become direct argv: no shell, no quoting hazards.
    assert!(
        text.contains(r#"(cmd "C:\\Program Files\\App\\App.exe" "runaction:00000000")"#),
        "{text}"
    );
}

#[test]
fn cmd_shell_syntax_goes_through_the_shell() {
    let mut p = Project::starter();
    p.layers[0].map.insert(
        "a".into(),
        Action::Cmd {
            command: "start notepad && echo done".into(),
        },
    );
    let text = render(&p);
    validate(&text, HashMap::new()).unwrap_or_else(|prob| panic!("{prob:#?}\n---\n{text}"));
    if cfg!(windows) {
        assert!(text.contains(r#"(cmd "cmd.exe" "/C" "start notepad && echo done")"#), "{text}");
    } else {
        assert!(text.contains(r#"(cmd "sh" "-c" "start notepad && echo done")"#), "{text}");
    }
}

#[test]
fn cmd_without_cmd_actions_omits_danger_flag() {
    let text = render(&Project::starter());
    assert!(!text.contains("danger-enable-cmd"), "{text}");
}

#[test]
fn cmd_action_escapes_quotes_and_backslashes() {
    // Quoted path with spaces and a trailing backslash word: argv split.
    let a = Action::Cmd {
        command: r#""C:\my tools\app.exe" arg "second word""#.into(),
    };
    let rendered = render_action(&a);
    assert_eq!(
        rendered,
        r#"(cmd "C:\\my tools\\app.exe" "arg" "second word")"#
    );
}

#[test]
fn model_roundtrips_through_json() {
    let p = Project::starter();
    let json = serde_json::to_string(&p).unwrap();
    let back: Project = serde_json::from_str(&json).unwrap();
    assert_eq!(p, back);
}

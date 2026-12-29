    let mut profile = serde_json::json!({ "permission": "ask" });
    let address = std::env::var("ARX_MODEL_URL").ok();
    let model = std::env::var("ARX_MODEL_ID").ok();
    if address.is_some() || model.is_some() {
        let invalid = || io::Error::new(io::ErrorKind::InvalidInput, "Check ARX_MODEL_URL and ARX_MODEL_ID");
        let url = url::Url::parse(address.as_deref().unwrap_or_default()).map_err(|_| invalid())?;
        let id = model.as_deref().map(str::trim).filter(|id| !id.is_empty()).ok_or_else(invalid)?;
        if !matches!(url.scheme(), "http" | "https") || !url.username().is_empty()
            || url.password().is_some() || url.query().is_some() || url.fragment().is_some()
        {
            return Err(invalid());
        }
        profile["providers"] = serde_json::json!({
            "arx": {
                "package": "@opencode/ai/providers/openai-compatible",
                "settings": { "baseURL": url.as_str() },
                "models": { (id): {} }
            }
        });
    }
    let mut environment = env.clone();
    environment.insert("OPENCODE_CONFIG_PROJECT_DISABLE".into(), "1".into());
    environment.insert("OPENCODE_DISABLE_MODELS_FETCH".into(), "1".into());
    environment.insert("OPENCODE_DISABLE_AUTOUPDATE".into(), "1".into());
    environment.insert("OPENCODE_CONFIG_CONTENT".into(), profile.to_string());
    let env = &environment;

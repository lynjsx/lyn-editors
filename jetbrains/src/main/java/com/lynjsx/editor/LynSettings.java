package com.lynjsx.editor;

import com.intellij.openapi.application.ApplicationManager;
import com.intellij.openapi.components.PersistentStateComponent;
import com.intellij.openapi.components.Service;
import com.intellij.openapi.components.State;
import com.intellij.openapi.components.Storage;
import com.intellij.openapi.components.RoamingType;
import org.jetbrains.annotations.NotNull;

import java.util.TreeMap;

/** The commands the user named, by language. */
@Service(Service.Level.APP)
@State(name = "Lyn", storages = @Storage(value = "lyn.xml", roamingType = RoamingType.DISABLED))
public final class LynSettings implements PersistentStateComponent<LynSettings.Paths> {
    public static final class Paths {
        public TreeMap<String, String> paths = new TreeMap<>();
    }

    private Paths state = new Paths();

    public static LynSettings get() {
        return ApplicationManager.getApplication().getService(LynSettings.class);
    }

    public String path(String id) {
        return state.paths.getOrDefault(id, "");
    }

    public void setPath(String id, String path) {
        if (path.isBlank()) state.paths.remove(id);
        else state.paths.put(id, path.trim());
    }

    @Override
    public @NotNull Paths getState() {
        return state;
    }

    @Override
    public void loadState(@NotNull Paths loaded) {
        state = loaded;
    }
}

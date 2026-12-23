package com.lynjsx.editor;

/** Made by scripts/build.mjs: one factory for each language, since LSP4IJ doesn't say which server it asks for. */
public final class LynServers {
    private LynServers() {}

    public static final class LynPHP extends LynServerFactory {
        public LynPHP() {
            super("lyn");
        }
    }

    public static final class LynGo extends LynServerFactory {
        public LynGo() {
            super("lyng");
        }
    }

    public static final class LynRuby extends LynServerFactory {
        public LynRuby() {
            super("lynr");
        }
    }

    public static final class LynPerl extends LynServerFactory {
        public LynPerl() {
            super("lynp");
        }
    }

    public static final class LynPython extends LynServerFactory {
        public LynPython() {
            super("lynpy");
        }
    }

    public static final class LynJava extends LynServerFactory {
        public LynJava() {
            super("lynj");
        }
    }

    public static final class LynCSharp extends LynServerFactory {
        public LynCSharp() {
            super("lyncs");
        }
    }

    public static final class LynLua extends LynServerFactory {
        public LynLua() {
            super("lynl");
        }
    }

    public static final class LynZig extends LynServerFactory {
        public LynZig() {
            super("lynz");
        }
    }

    public static final class LynRust extends LynServerFactory {
        public LynRust() {
            super("lynrs");
        }
    }

    public static final class LynDart extends LynServerFactory {
        public LynDart() {
            super("lynd");
        }
    }

    public static final class LynElixir extends LynServerFactory {
        public LynElixir() {
            super("lynx");
        }
    }

    public static final class LynErlang extends LynServerFactory {
        public LynErlang() {
            super("lyne");
        }
    }

    public static final class LynOCaml extends LynServerFactory {
        public LynOCaml() {
            super("lyno");
        }
    }

    public static final class LynCOBOL extends LynServerFactory {
        public LynCOBOL() {
            super("lyncb");
        }
    }

    public static final class LynSwift extends LynServerFactory {
        public LynSwift() {
            super("lyns");
        }
    }

    public static final class LynTcl extends LynServerFactory {
        public LynTcl() {
            super("lynt");
        }
    }

    public static final class LynGleam extends LynServerFactory {
        public LynGleam() {
            super("lyngl");
        }
    }

    public static final class LynC extends LynServerFactory {
        public LynC() {
            super("lync");
        }
    }

    public static final class LynCpp extends LynServerFactory {
        public LynCpp() {
            super("lyncpp");
        }
    }

    public static final class LynPascal extends LynServerFactory {
        public LynPascal() {
            super("lynpa");
        }
    }

    public static final class LynRoc extends LynServerFactory {
        public LynRoc() {
            super("lynroc");
        }
    }

    public static final class LynMojo extends LynServerFactory {
        public LynMojo() {
            super("lynmojo");
        }
    }
}

(() => {
    'use strict';

    const Logger = {
        prefix: "RootObserver: ",
        info(msg) {
            console.log(this.prefix + msg);
        },
        error(msg, err) {
            console.log(this.prefix + "ERROR: " + msg + (err ? " :: " + err : ""));
        }
    };

    function hookNative(name, pathIndex) {
        try {
            const addr = Module.findExportByName("libc.so", name);
            if (addr === null) {
                Logger.info("Export not found: " + name);
                return;
            }

            Logger.info("Hooking " + name + " at " + addr);

            Interceptor.attach(addr, {
                onEnter(args) {
                    this.path = "<none>";
                    try {
                        const p = args[pathIndex];
                        if (p && !p.isNull()) {
                            this.path = p.readUtf8String();
                        }
                    } catch (_) {
                        this.path = "<unreadable>";
                    }
                },
                onLeave(retval) {
                    Logger.info(name + "(" + this.path + ") => " + retval);
                }
            });
        } catch (e) {
            Logger.error("Failed to hook " + name, e);
        }
    }

    function hookNativeObservers() {
        hookNative("open", 0);
        hookNative("openat", 1);
        hookNative("access", 0);
        hookNative("stat", 0);
        hookNative("lstat", 0);
        hookNative("fopen", 0);

        try {
            const propGet = Module.findExportByName("libc.so", "__system_property_get");
            if (propGet !== null) {
                Interceptor.attach(propGet, {
                    onEnter(args) {
                        this.key = "<unreadable>";
                        try {
                            this.key = args[0].readCString();
                        } catch (_) {}
                    },
                    onLeave(retval) {
                        Logger.info("__system_property_get(" + this.key + ") => " + retval);
                    }
                });
            }
        } catch (e) {
            Logger.error("Failed to hook __system_property_get", e);
        }
    }

    function hookJavaObservers() {
        Java.perform(function () {
            try {
                const Build = Java.use("android.os.Build");
                Logger.info("Build.TAGS = " + Build.TAGS.value);
                Logger.info("Build.TYPE = " + Build.TYPE.value);
                Logger.info("Build.FINGERPRINT = " + Build.FINGERPRINT.value);
            } catch (e) {
                Logger.error("Build logging failed", e);
            }

            try {
                const File = Java.use("java.io.File");

                File.exists.implementation = function () {
                    const path = this.getAbsolutePath();
                    const ret = this.exists();
                    Logger.info("File.exists(" + path + ") => " + ret);
                    return ret;
                };

                File.length.implementation = function () {
                    const path = this.getAbsolutePath();
                    const ret = this.length();
                    Logger.info("File.length(" + path + ") => " + ret);
                    return ret;
                };
            } catch (e) {
                Logger.error("File hooks failed", e);
            }

            try {
                const Runtime = Java.use("java.lang.Runtime");

                Runtime.exec.overload("java.lang.String").implementation = function (cmd) {
                    Logger.info('Runtime.exec("' + cmd + '")');
                    return this.exec(cmd);
                };

                Runtime.exec.overload("[Ljava.lang.String;").implementation = function (cmdArray) {
                    let joined = "<null>";
                    try {
                        joined = cmdArray ? cmdArray.join(" ") : "<null>";
                    } catch (_) {}
                    Logger.info("Runtime.exec([" + joined + "])");
                    return this.exec(cmdArray);
                };
            } catch (e) {
                Logger.error("Runtime hooks failed", e);
            }

            try {
                const PM = Java.use("android.app.ApplicationPackageManager");
                PM.getPackageInfo.overload("java.lang.String", "int").implementation = function (pkg, flags) {
                    Logger.info("getPackageInfo(" + pkg + ", " + flags + ")");
                    return this.getPackageInfo(pkg, flags);
                };
            } catch (e) {
                Logger.error("PackageManager hooks failed", e);
            }
        });
    }

    Logger.info("Initializing observer...");
    hookNativeObservers();

    if (Java.available) {
        hookJavaObservers();
    } else {
        Logger.info("Java not available");
    }

    Logger.info("Observer initialized");
})();
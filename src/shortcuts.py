"""Wayland shortcut portal. The session ends when Orbit closes stdin."""
import os, sys, shutil
from gi.repository import Gio, GLib

bus = Gio.bus_get_sync(Gio.BusType.SESSION, None)
service = "org.freedesktop.portal.Desktop"
root = "/org/freedesktop/portal/desktop"
interface = "org.freedesktop.portal.GlobalShortcuts"
loop = GLib.MainLoop()
session = None
pending = None
ready = False

def request(method, args):
    global pending
    pending, = bus.call_sync(service, root, interface, method, args, None,
                             Gio.DBusCallFlags.NONE, 5000, None).unpack()

def response(conn, sender, path, iface, name, params):
    global session, ready, pending
    if path != pending:
        return
    pending = None
    status, result = params.unpack()
    if status:
        loop.quit()
        return
    if session is None:
        session = result["session_handle"]
        shortcuts = [(key, {"description": GLib.Variant("s", title),
                            "preferred_trigger": GLib.Variant("s", "CTRL+ALT+" + key)})
                     for key, title in [("o", "Open Orbit"), ("m", "Orbit Mini")]]
        request("BindShortcuts", GLib.Variant("(oa(sa{sv})sa{sv})",
                                              (session, shortcuts, "", {})))
    else:
        ready = {key for key, opts in result.get("shortcuts", [])} >= {"o", "m"}
        if not ready:
            loop.quit()

def activated(conn, sender, path, iface, name, params):
    handle, key, *_ = params.unpack()
    if ready and handle == session and key in ("o", "m"):
        print(key, flush=True)

bus.signal_subscribe(service, "org.freedesktop.portal.Request", "Response",
                     None, None, Gio.DBusSignalFlags.NONE, response)
bus.signal_subscribe(service, interface, "Activated", root, None,
                     Gio.DBusSignalFlags.NONE, activated)
GLib.io_add_watch(sys.stdin, GLib.IO_HUP, lambda *_: loop.quit())
GLib.timeout_add_seconds(90, lambda: False if ready else loop.quit())
def gnome_keys():
    # Keep shortcuts scoped to the running helper; never replace user entries.
    global ready
    app = Gio.Application(application_id="io.github.runovs.OrbitShortcuts")
    for key in ("o", "m"):
        action = Gio.SimpleAction.new(key, None)
        action.connect("activate", lambda a, _: print(a.get_name(), flush=True))
        app.add_action(action)
    if not app.register(None) or app.get_is_remote() or not shutil.which("gapplication"):
        return
    schema = "org.gnome.settings-daemon.plugins.media-keys"
    source = Gio.SettingsSchemaSource.get_default()
    if not source or not source.lookup(schema, True) or not source.lookup(schema + ".custom-keybinding", True):
        return
    parent = Gio.Settings.new(schema)
    field = "custom-keybindings"
    prefix = "/org/gnome/settings-daemon/plugins/media-keys/custom-keybindings/"
    existing = parent.get_strv(field)
    def binding(path):
        return Gio.Settings.new_with_path(schema + ".custom-keybinding", path)
    import gi
    gi.require_version("Gtk","3.0")
    from gi.repository import Gtk
    occupied = [Gtk.accelerator_parse(binding(p).get_string("binding"))[:2] for p in existing]
    entries = {}
    for key, title in [("o","Open Orbit"), ("m","Orbit Mini")]:
        path = prefix + "orbit-" + key + "/"
        accel = "<Control><Alt>" + key
        if path in existing or Gtk.accelerator_parse(accel)[:2] in occupied:
            return
        obj = binding(path)
        if any(obj.get_user_value(f) is not None for f in ("name","binding","command")):
            return
        entries[path] = (obj, {"name":title,"binding":accel,
                               "command":"gapplication action io.github.runovs.OrbitShortcuts " + key})
    try:
        for obj, values in entries.values():
            for field_name, value in values.items():
                if not obj.set_string(field_name,value):
                    return
        if not parent.set_strv(field, existing + list(entries)):
            return
        Gio.Settings.sync()
        ready = True
        loop.run()
    finally:
        owned = {path for path,(obj,values) in entries.items()
                 if all(obj.get_string(k)==v for k,v in values.items())}
        if owned:
            parent.set_strv(field,[p for p in parent.get_strv(field) if p not in owned])
            for path in owned:
                obj,values = entries[path]
                for k in values:
                    obj.reset(k)
            Gio.Settings.sync()

def supported():
    try:
        xml, = bus.call_sync(service, root, "org.freedesktop.DBus.Introspectable",
                             "Introspect", None, None, Gio.DBusCallFlags.NONE, 5000, None).unpack()
        return interface in xml
    except GLib.Error:
        return False

if "GNOME" in os.environ.get("XDG_CURRENT_DESKTOP","").upper() and not supported():
    gnome_keys()
else:
    request("CreateSession", GLib.Variant("(a{sv})", ({"session_handle_token": GLib.Variant("s", "orbit")},)))
    loop.run()

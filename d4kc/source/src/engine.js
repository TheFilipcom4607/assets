// Runs the real Anduril firmware (compiled to WebAssembly) against a virtual clock and button.
const STATES = ['off','ramp','lockout','batt','temp','beacon','sos','strobe','momentary','tactical','version','povd','number','cfgRamp','cfgSimple','cfgExtras','cfgVolt','cfgTherm','cfgAutolock','cfgTactical','cfgMisc','cfgChannels'];
const FIELDS = ['ramp_style','ramp_2c_style','ramp_floors','ramp_ceils','ramp_stepss','simple_ui_active','ramp_2c_style_simple','dont_ramp_after_moon','manual_memory','manual_memory_timer','channel_mode','channel_modes_enabled','blink_channel','tint_ramp_style','smooth_steps_style','strobe_type','strobe_delays','bike_flasher_brightness','beacon_seconds','voltage_correction','therm_ceil','therm_cal_offset','aux_low_ramp_level','aux_high_ramp_level','auxrgb_off_mode','auxrgb_lockout_mode','post_off_voltage','aux_while_on','aw2016_level_lo','aw2016_level_hi','aw2016_level_on','aw2016_level_povd','autolock_time','tactical_levels','channel_mode_args','strobe_channels'];

class Light {
  constructor(module) { this.module = module; this.us = 0; this.eep = null; this.pressed = false; this.cv = 395; this.temp = 24; }

  async power(on = true) {           // connect the battery (or a firmware reboot)
    this.x = null;
    if (!on) return;
    const env = {
      yield: () => {
        if (this.x.asyncify_get_state() === 2) this.x.asyncify_stop_rewind();
        else { this.parked = true; this.x.asyncify_start_unwind(this.asy); }
      },
      reboot: () => { throw 'reboot'; },
    };
    const { exports: x } = await WebAssembly.instantiate(this.module, { env });
    this.x = x;
    this.asy = x.asy();
    if (this.eep) new Uint8Array(x.memory.buffer, x.eep(), 256).set(this.eep);
    x.clock(this.us); x.battery(this.cv); x.heat(this.temp); x.button(this.pressed ? 1 : 0);
    this.parked = false;
    await this.run(1);
  }
  async run(ms) {                    // let `ms` milliseconds pass on the light
    const x = this.x;
    if (!x) return;
    this.us += ms * 1000;
    if (this.parked && x.now() >= this.us) return;   // the light is already there
    x.until(this.us);
    if (this.parked) { this.parked = false; x.asyncify_start_rewind(this.asy); }
    try { x.fw(); }
    catch (e) {
      if (e !== 'reboot') throw e;
      this.eep = new Uint8Array(x.memory.buffer, x.eep(), 256).slice();
      return this.power();
    }
    x.asyncify_stop_unwind();
  }
  button(down) { this.pressed = down; if (this.x) this.x.button(down ? 1 : 0); }
  snap() { return { mem: new Uint8Array(this.x.memory.buffer).slice(), us: this.us, parked: this.parked }; }
  back(s) { new Uint8Array(this.x.memory.buffer).set(s.mem); this.us = s.us; this.parked = s.parked; this.pressed = false; }
  forget() { this.eep = null; }
  save() { return new Uint8Array(this.x.memory.buffer, this.x.eep(), 256).slice(); }

  get state() { return STATES[this.x.state(0)]; }
  get under() { return STATES[this.x.state(1)]; }
  get cfg() {
    const { buffer } = this.x.memory, base = this.x.cfg(), t = new Uint16Array(buffer, this.x.fields(), FIELDS.length * 2), out = {};
    FIELDS.forEach((name, i) => {
      const b = new Uint8Array(buffer, base + t[i * 2], t[i * 2 + 1]);
      out[name] = name === 'channel_modes_enabled' ? b[0] | b[1] << 8 : name === 'therm_cal_offset' ? b[0] << 24 >> 24 : b.length > 1 ? [...b] : b[0];
    });
    return out;
  }
  poke(name, value) {                // put a setting straight into the light's memory
    const i = FIELDS.indexOf(name), { buffer } = this.x.memory, t = new Uint16Array(buffer, this.x.fields(), FIELDS.length * 2);
    const b = new Uint8Array(buffer, this.x.cfg() + t[i * 2], t[i * 2 + 1]);
    if (name === 'channel_modes_enabled') { b[0] = value & 255; b[1] = value >> 8; }
    else if (Array.isArray(value)) b.set(value); else b[0] = value;
  }
  get rgb() {                        // front aux LEDs, as the dimming chip sees them
    const r = new Uint8Array(this.x.memory.buffer, this.x.aw(), 64);
    if (!r[1] || !r[0x30]) return { c: [0, 0, 0], power: 0, breathe: 0 };
    const mA = { 2: 5, 3: 10, 0: 15, 1: 30 }[r[4] & 3];
    return { c: [r[0x35], r[0x34], r[0x36]], power: mA * (r[0x32] & 15) / 15, breathe: r[0x31] & 16 ? r[0x38] : 0 };
  }
}

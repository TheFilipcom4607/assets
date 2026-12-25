// exports for the page
#define EXPORT(n) __attribute__((export_name(#n)))
void *memset(void *d, int c, size_t n) { uint8_t *p = d; while (n--) *p++ = c; return d; }
void *memcpy(void *d, const void *s, size_t n) { uint8_t *p = d; const uint8_t *q = s; while (n--) *p++ = *q++; return d; }
static uint32_t asy[2 + 4096];
EXPORT(asy) uint32_t *x_asy(void) { asy[0] = (uint32_t)&asy[2]; asy[1] = (uint32_t)&asy[2 + 4096]; return asy; }
EXPORT(fw) void x_fw(void) { main(); }
EXPORT(until) void x_until(double us) { host_target = (uint64_t)us; }
EXPORT(clock) void x_clock(double us) { host_now = (uint64_t)us; host_next_tick = host_now + host_tick_us; }
EXPORT(button) void x_button(int p) { if (p != host_pressed) { host_pressed = p; host_switch_isr(); } }
EXPORT(battery) void x_battery(int cv) { host_cv = cv; }
EXPORT(heat) void x_heat(int c) { host_temp = c; }
EXPORT(eep) uint8_t *x_eep(void) { return host_eep; }
EXPORT(aw) uint8_t *x_aw(void) { return host_aw; }
EXPORT(level) int x_level(void) { return actual_level; }
EXPORT(mem) int x_mem(void) { return memorized_level; }
EXPORT(chan) int x_chan(void) { return channel_mode; }
EXPORT(aux1) int x_aux1(void) { return host_aux1; }
EXPORT(clicks) int x_clicks(void) { return (current_event & B_CLICK) ? (current_event & B_COUNT) : 0; }
EXPORT(held) int x_held(void) { return (current_event & B_CLICK) && (current_event & B_HOLD) && (current_event & B_PRESS); }
EXPORT(item) int x_item(void) { return config_step; }
EXPORT(number) int x_number(void) { return number_entry_value; }
EXPORT(sunset) int x_sunset(void) { return sunset_timer; }
EXPORT(strobe) int x_strobe(void) { return current_strobe_type; }
EXPORT(momentary) int x_momentary(void) { return momentary_mode; }
EXPORT(battcolor) int x_battcolor(void) { return batt_color_mode; }
EXPORT(asleep) int x_asleep(void) { return go_to_standby; }
static int which(StatePtr s) {
    static const StatePtr all[] = { off_state, steady_state, lockout_state, battcheck_state,
        tempcheck_state, beacon_state, sos_state, strobe_state, momentary_state, tactical_state,
        version_check_state, smooth_povd_state, number_entry_state, ramp_config_state,
        simple_ui_config_state, ramp_extras_config_state, voltage_config_state,
        thermal_config_state, autolock_config_state, tactical_config_state,
        globals_config_state, channel_mode_config_state };
    for (unsigned i = 0; i < sizeof(all) / sizeof(all[0]); i++) if (all[i] == s) return i;
    return -1;
}
// state at depth d from the top of the stack (0 = current)
EXPORT(state) int x_state(int d) { return state_stack_len > d ? which(state_stack[state_stack_len - 1 - d]) : -1; }
#define F(name) (uint16_t)offsetof(Config, name), (uint16_t)sizeof(((Config *)0)->name)
static const uint16_t fields[] = { F(ramp_style), F(ramp_2c_style), F(ramp_floors), F(ramp_ceils), F(ramp_stepss),
    F(simple_ui_active), F(ramp_2c_style_simple), F(dont_ramp_after_moon), F(manual_memory), F(manual_memory_timer),
    F(channel_mode), F(channel_modes_enabled), F(blink_channel), F(tint_ramp_style), F(smooth_steps_style), F(strobe_type),
    F(strobe_delays), F(bike_flasher_brightness), F(beacon_seconds), F(voltage_correction), F(therm_ceil), F(therm_cal_offset),
    F(aux_low_ramp_level), F(aux_high_ramp_level), F(auxrgb_off_mode), F(auxrgb_lockout_mode), F(post_off_voltage),
    F(aux_while_on), F(aw2016_level_lo), F(aw2016_level_hi), F(aw2016_level_on), F(aw2016_level_povd), F(autolock_time),
    F(tactical_levels), F(channel_mode_args), F(strobe_channels) };
EXPORT(fields) const uint16_t *x_fields(void) { return fields; }
EXPORT(cfg) uint8_t *x_cfg(void) { return (uint8_t *)&cfg; }
EXPORT(now) double x_now(void) { return (double)host_now; }

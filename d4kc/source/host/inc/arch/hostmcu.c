#pragma once
__attribute__((import_module("env"), import_name("yield"))) void js_yield(void);
__attribute__((import_module("env"), import_name("reboot"))) void js_reboot(void);
uint8_t host_div = 1, host_vref, host_port, host_aux1;
uint16_t host_dac;
uint8_t host_eep[EEPROM_SIZE];
uint8_t host_pressed, host_adc_on, host_therm, host_woke;
uint16_t host_cv = 395;      // battery, centivolts
int16_t host_temp = 24;      // degrees C
uint64_t host_now, host_target, host_next_tick = 15625;
uint32_t host_tick_us = 15625;

uint8_t eeprom_read_byte(uint8_t *a) { return host_eep[(uint32_t)a & 255]; }
void eeprom_update_byte(uint8_t *a, uint8_t v) { host_eep[(uint32_t)a & 255] = v; }

void host_advance(uint32_t us) {
    uint64_t end = host_now + us;
    for (;;) {
        uint8_t tick = (end >= host_next_tick);
        host_now = tick ? host_next_tick : end;
        if (tick) {
            host_next_tick += host_tick_us;
            host_wdt_isr();
            if (host_adc_on) host_adc_isr();
        }
        if (host_now >= host_target) js_yield();
        if (! tick) return;
    }
}
// wait for whatever wakes the chip: clock tick, button, or finished ADC
void host_sleep(void) {
    // awake: the free-running ADC finishes a reading every ~0.1 ms, which wakes the chip
    if (host_adc_on) { host_advance(100); host_adc_isr(); if (adc_active_now) host_adc_isr(); return; }
    uint64_t t = host_next_tick;
    host_woke = 0;
    while (host_now < t && ! host_woke) {
        uint32_t left = t - host_now;
        host_advance(left < 2000 ? left : 2000);
    }
}
uint8_t host_switch_port(void) { host_advance(20); return host_pressed ? 0 : (1 << 4); }

void clock_prescale_set(uint8_t n) { host_div = n; }
void mcu_set_admux_therm(void) { host_therm = 1; }
void mcu_set_admux_voltage(void) { host_therm = 0; }
void mcu_adc_sleep_mode(void) {}
void mcu_adc_start_measurement(void) { host_adc_on = 1; }
void mcu_adc_off(void) { host_adc_on = 0; }
void mcu_adc_vect_clear(void) {}
uint16_t mcu_adc_result(void) {
    if (host_therm) return (host_temp + 275) * 64 + 32;
    return (uint32_t)host_cv * 64 * 1024 / VOLTAGE_SLOPE + 32;
}
uint8_t mcu_vdd_raw2cooked(uint16_t m) { return (mcu_vdd_raw2cooked16(m) + cV16) / 128; }
uint16_t mcu_vdd_raw2cooked16(uint16_t m) {
    return ((uint32_t)m * (VOLTAGE_SLOPE + (3 * VOLTAGE_CORRECTION)) / 1024) + (VOLTAGE_OFFSET * cV16);
}
uint16_t mcu_temp_raw2cooked(uint16_t m) { return m; }
uint8_t mcu_adc_lsb(void) { return (uint8_t)(host_now >> 7); }
void mcu_wdt_active(void) { host_tick_us = 15625; host_next_tick = host_now + host_tick_us; }
void mcu_wdt_standby(void) { host_tick_us = 125000; host_next_tick = host_now + host_tick_us; }
void mcu_wdt_stop(void) {}
void mcu_wdt_vect_clear(void) {}
void mcu_switch_vect_clear(void) { host_woke = 1; }
void mcu_pcint_on(void) {}
void mcu_pcint_off(void) {}
void mcu_set_aux1_power(uint8_t p) { host_aux1 = p; }
void reboot(void) { js_reboot(); }
void prevent_reboot_loop(void) {}

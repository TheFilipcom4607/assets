// arch/ layer for "hostmcu": same API as arch/avr32dd20.h
#pragma once
#include "hostavr.h"
#define F_CPU 12000000UL
#define BOGOMIPS (F_CPU/3800)
#define DELAY_ZERO_TIME 1020
#define DELAY_FACTOR 100
enum { clock_div_1=1, clock_div_2=2, clock_div_4=4 };
void clock_prescale_set(uint8_t n);
extern uint16_t host_dac; extern uint8_t host_vref, host_port;
#define DAC_LVL host_dac
#define DAC_VREF host_vref
#define V10 1
#define V20 2
#define V25 3
#define V40 4
#define PORTA_OUT host_port
#define PORTC_OUT host_port
#define hwdef_set_admux_therm mcu_set_admux_therm
void mcu_set_admux_therm(void);
#define hwdef_set_admux_voltage mcu_set_admux_voltage
void mcu_set_admux_voltage(void);
void mcu_adc_sleep_mode(void);
void mcu_adc_start_measurement(void);
void mcu_adc_off(void);
#define ADC_vect host_adc_isr
void host_adc_isr(void);
void mcu_adc_vect_clear(void);
uint16_t mcu_adc_result(void);
#define VOLTAGE_SLOPE 1024
#define VOLTAGE_OFFSET 0
#define voltage_raw2cooked mcu_vdd_raw2cooked
uint8_t mcu_vdd_raw2cooked(uint16_t m);
#define voltage_raw2cooked16 mcu_vdd_raw2cooked16
uint16_t mcu_vdd_raw2cooked16(uint16_t m);
#define temp_raw2cooked mcu_temp_raw2cooked
uint16_t mcu_temp_raw2cooked(uint16_t m);
uint8_t mcu_adc_lsb(void);
void mcu_wdt_active(void);
void mcu_wdt_standby(void);
void mcu_wdt_stop(void);
#define WDT_vect host_wdt_isr
void host_wdt_isr(void);
void mcu_wdt_vect_clear(void);
#define SWITCH_VECT host_switch_isr
void host_switch_isr(void);
void mcu_switch_vect_clear(void);
void mcu_pcint_on(void);
void mcu_pcint_off(void);
#define set_aux1_power mcu_set_aux1_power
void mcu_set_aux1_power(uint8_t power);
#define set_auxrgb_power mcu_set_auxrgb_power
void reboot(void);
void prevent_reboot_loop(void);

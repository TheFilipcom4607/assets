// stand-ins for avr-libc, so Anduril's own code can run off-chip
#pragma once
#include <stdint.h>
#include <stddef.h>
#undef NULL
#define NULL 0
#define PROGMEM
#define pgm_read_byte(x) (*(const uint8_t *)(x))
#define pgm_read_word(x) (*(const uint16_t *)(x))
#define cli()
#define sei()
#define ISR(v) void v(void)
#define PROGMEM_SIZE 32768
#define EEPROM_SIZE 256
uint8_t eeprom_read_byte(uint8_t *a);
void eeprom_update_byte(uint8_t *a, uint8_t v);
void host_advance(uint32_t us);
void host_sleep(void);
extern uint8_t host_div;
#define _delay_loop_2(n) host_advance((uint32_t)(n) * host_div * 1000 / BOGOMIPS)
#define SLEEP_MODE_PWR_DOWN 0
#define SLEEP_MODE_IDLE 1
#define SLEEP_MODE_STANDBY 2
#define set_sleep_mode(m)
#define sleep_enable()
#define sleep_disable()
#define sleep_cpu() host_sleep()
#define PIN5_bm 32
#define PIN6_bm 64
#define PIN7_bm 128
#define PIN1_bp 1
#define PIN4_bp 4

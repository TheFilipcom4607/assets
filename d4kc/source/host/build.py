import re, subprocess, sys, pathlib, shutil
S = pathlib.Path(__file__).resolve().parent.parent
def build(rev, name, version):
    src = S/'host'/'build'/name
    shutil.rmtree(src, ignore_errors=True); src.mkdir(parents=True)
    tar = subprocess.run(['git','-C',str(S/'anduril'),'archive',rev], check=True, capture_output=True).stdout
    subprocess.run(['tar','-x','-C',str(src)], input=tar, check=True)
    def patch(path, fn):
        p = src/path; t = p.read_text(); n = fn(t); assert n != t, path; p.write_text(n)
    # hardware only: pin setup, i2c bus, chip fuses. UI and core files are not edited, except to make one static readable.
    def hw(t):
        a = t.index('inline void hwdef_setup() {'); b = t.index('#define LAYOUT_DEFINED')
        t = t[:a] + 'void hwdef_setup() { aw2016_hwdef_setup(); }\n\n' + t[b:]
        t = re.sub(r'// e-switch\n#ifndef SWITCH_PIN.*?#endif\n', '#define SWITCH_PIN 4\nuint8_t host_switch_port(void);\n#define SWITCH_PORT host_switch_port()\n', t, flags=re.S)
        return t
    patch('hw/hank/lume-x1-c/hwdef.h', hw)
    def aw(t):
        i = t.rindex('////////// TWI / I2C stuff //////////')
        t = t[:i] + '''uint8_t host_aw[256];
static uint8_t twi_read_byte (uint8_t addr, uint8_t reg) { return host_aw[reg]; }
static void aw2016_write_reg (uint8_t reg, uint8_t val) { host_aw[reg] = val; }
'''
        t = re.sub(r'    TWI0\.\w+ = .*?;.*\n', '', t)
        t = t.replace('static uint8_t twi_write (uint8_t addr, uint8_t *data, uint8_t len);\n', '')
        return t.replace('_delay_ms(2);', 'host_advance(2000);')
    patch('lib/aw2016/aw2016.c', aw)
    patch('ui/anduril/config-mode.c', lambda t: t.replace('    static uint8_t config_step;\n', '').replace('uint8_t config_state_base(', 'uint8_t config_step;\nuint8_t config_state_base(', 1))
    # the real chip's clock keeps running while loop() spins; the fake one needs a nudge
    patch('fsm/main.c', lambda t: t.replace('        loop();\n', '        loop(); host_advance(50);\n'))
    shutil.copy(S/'host/inc/arch/hostmcu.h', src/'arch'); shutil.copy(S/'host/inc/arch/hostmcu.c', src/'arch')
    (src/'ui/anduril/version.h').write_text('#define VERSION_NUMBER "%s"\n' % version)
    (src/'main.c').write_text('#include "ui/anduril/anduril.c"\n#include "%s"\n' % (S/'host/api.c'))
    exports = ['-Wl,--no-entry','-Wl,--strip-all','-Wl,-z,stack-size=32768','-Wl,--initial-memory=196608']
    raw = src/'raw.wasm'
    cmd = [str(S/'tools/zigenv/bin/python'),'-m','ziglang','cc','-target','wasm32-freestanding','-Os','-std=gnu99','-fgnu89-inline','-fshort-enums',
        '-fno-builtin','-fno-sanitize=all','-nostdlib','-w','-DMCUNAME=hostmcu','-DMCU=0x32dd20','-DMODEL_NUMBER="0283"',
        '-DCFG_H=hw/hank/lume-x1-c/anduril.h','-I',str(S/'host/inc'),'-I',str(src),'-I',str(src/'ui'),'-I',str(src/'hw'),
        *exports,'-o',str(raw),str(src/'main.c')]
    r = subprocess.run(cmd, capture_output=True, text=True)
    if r.returncode: print(r.stderr[:6000]); sys.exit(1)
    out = S/'host/build'/(name+'.wasm')
    subprocess.run([str(S/'tools/node_modules/.bin/wasm-opt'),str(raw),'-O3','--enable-bulk-memory','--enable-sign-ext','--enable-mutable-globals','--enable-nontrapping-float-to-int',
        '--asyncify','--pass-arg=asyncify-imports@env.yield','-Oz','-o',str(out)], check=True)
    print(name, raw.stat().st_size, '->', out.stat().st_size)
which = {'shipped': ('a00e653','2026-09-12+12'), 'latest': ('r2026-12-11','2026-12-11')}
build(which[sys.argv[1]][0], sys.argv[1], which[sys.argv[1]][1])

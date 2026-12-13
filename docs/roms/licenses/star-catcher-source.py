#!/usr/bin/env python3
"""Star Catcher - an original mini HuCard game for Pocket Retro.

Written from scratch for the TurboGrafx room shelf (no clearly
redistribution-licensed PCE homebrew ROM was available to bundle, so
the room ships with this instead). MIT licensed; see
star-catcher-LICENSE.txt. This script is the full source: it contains
a tiny HuC6280 assembler subset plus the game, and emits the 32 KB
HuCard image.

Game: catch falling stars with your ship. Left/right moves, RUN or I
starts. Miss three stars and it's over. Speed rises as you score.
"""
import sys

# ---------------- tiny assembler ----------------
class Asm:
    def __init__(self, org=0xE000):
        self.org = org
        self.buf = bytearray()
        self.labels = {}
        self.fixups = []  # (pos, kind, label)
    @property
    def pc(self):
        return self.org + len(self.buf)
    def label(self, name):
        self.labels[name] = self.pc
    def db(self, *vals):
        for v in vals:
            if isinstance(v, (bytes, bytearray)):
                self.buf += v
            else:
                self.buf.append(v & 0xFF)
    def dw(self, v):
        self.buf += bytes([v & 0xFF, (v >> 8) & 0xFF])
    def op(self, opcode, operand=None, kind=None):
        self.buf.append(opcode)
        if kind == 'imm' or kind == 'zp':
            self.buf.append(operand & 0xFF)
        elif kind == 'abs':
            self.dw(operand)
        elif kind == 'label':
            self.fixups.append((len(self.buf), 'abs', operand))
            self.dw(0)
        elif kind == 'branch':
            self.fixups.append((len(self.buf), 'rel', operand))
            self.buf.append(0)
        elif kind == 'imm_label_lo':
            self.fixups.append((len(self.buf), 'lo', operand))
            self.buf.append(0)
        elif kind == 'imm_label_hi':
            self.fixups.append((len(self.buf), 'hi', operand))
            self.buf.append(0)
    def resolve(self):
        for pos, kind, name in self.fixups:
            target = self.labels[name]
            if kind == 'abs':
                self.buf[pos] = target & 0xFF
                self.buf[pos + 1] = (target >> 8) & 0xFF
            elif kind == 'rel':
                rel = target - (self.org + pos + 1)
                assert -128 <= rel <= 127, (name, rel)
                self.buf[pos] = rel & 0xFF
            elif kind == 'lo':
                self.buf[pos] = target & 0xFF
            elif kind == 'hi':
                self.buf[pos] = (target >> 8) & 0xFF
        return bytes(self.buf)

a = Asm()
# zp vars (zero page is $2000-$20FF on HuC6280; zp operands are offsets)
V = {}
for i, name in enumerate([
    'tmp','tmp2','ptr_lo','ptr_hi','frame','state','ship_x','score_lo','score_hi',
    'lives','spawn_t','fall_t','fall_rate','rng','pad_dir','pad_btn','pad_prev',
    'sound_t','move_t','star_idx','draw_x','draw_y','draw_tile','draw_pal',
    'txt_lo','txt_hi','num_lo','num_hi','digit','str_x','str_y','str_pal']):
    V[name] = i
STAR_X = 0x40   # 4 stars: x at +0..3, y +4..7, active +8..11
STAR_Y = 0x44
STAR_ON = 0x48

def lda_i(v): a.op(0xA9, v, 'imm')
def lda_z(v): a.op(0xA5, V[v] if isinstance(v, str) else v, 'zp')
def lda_abs(v): a.op(0xAD, v, 'abs')
def lda_absx(v): a.op(0xBD, v, 'abs')
def lda_zx(v): a.op(0xB5, v, 'zp')
def ldx_i(v): a.op(0xA2, v, 'imm')
def ldy_i(v): a.op(0xA0, v, 'imm')
def sta_z(v): a.op(0x85, V[v] if isinstance(v, str) else v, 'zp')
def sta_abs(v): a.op(0x8D, v, 'abs')
def sta_absx(v): a.op(0x9D, v, 'abs')
def sta_zx(v): a.op(0x95, v, 'zp')
def stx_z(v): a.op(0x86, V[v] if isinstance(v, str) else v, 'zp')
def inc_z(v): a.op(0xE6, V[v] if isinstance(v, str) else v, 'zp')
def dec_z(v): a.op(0xC6, V[v] if isinstance(v, str) else v, 'zp')
def cmp_i(v): a.op(0xC9, v, 'imm')
def cmp_z(v): a.op(0xC5, V[v] if isinstance(v, str) else v, 'zp')
def cpx_i(v): a.op(0xE0, v, 'imm')
def and_i(v): a.op(0x29, v, 'imm')
def ora_i(v): a.op(0x09, v, 'imm')
def eor_i(v): a.op(0x49, v, 'imm')
def adc_i(v): a.op(0x69, v, 'imm')
def sbc_i(v): a.op(0xE9, v, 'imm')
def adc_z(v): a.op(0x65, V[v] if isinstance(v, str) else v, 'zp')
def sbc_z(v): a.op(0xE5, V[v] if isinstance(v, str) else v, 'zp')
def jmp(l): a.op(0x4C, l, 'label')
def jsr(l): a.op(0x20, l, 'label')
def beq(l): a.op(0xF0, l, 'branch')
def bne(l): a.op(0xD0, l, 'branch')
def bcc(l): a.op(0x90, l, 'branch')
def bcs(l): a.op(0xB0, l, 'branch')
def bmi(l): a.op(0x30, l, 'branch')
def bpl(l): a.op(0x10, l, 'branch')
def bra(l): a.op(0x80, l, 'branch')
def rts(): a.op(0x60)
def rti(): a.op(0x40)
def sei(): a.op(0x78)
def cli(): a.op(0x58)
def cld(): a.op(0xD8)
def clc(): a.op(0x18)
def sec(): a.op(0x38)
def inx(): a.op(0xE8)
def iny(): a.op(0xC8)
def dex(): a.op(0xCA)
def dey(): a.op(0x88)
def tax(): a.op(0xAA)
def tay(): a.op(0xA8)
def txa(): a.op(0x8A)
def tya(): a.op(0x98)
def pha(): a.op(0x48)
def pla(): a.op(0x68)
def asl_a(): a.op(0x0A)
def lsr_a(): a.op(0x4A)
def st0(v): a.op(0x03, v, 'imm')
def st1(v): a.op(0x13, v, 'imm')
def st2(v): a.op(0x23, v, 'imm')
def tam(v): a.op(0x53, v, 'imm')

VDC = 0x0000; VCE = 0x0400; PSG = 0x0800; PAD = 0x1000

def vdc_reg(reg, val):
    st0(reg); st1(val & 0xFF); st2((val >> 8) & 0xFF)

# ---------------- reset / init ----------------
a.label('reset')
sei(); cld()
ldx_i(0xFF); a.op(0x9A)          # TXS
lda_i(0xF8); tam(0x02)           # MPR1 = RAM bank
lda_i(0x00); tam(0x04)           # MPR2 = ROM bank 0 (data lives with code)
# clear zp + RAM page
lda_i(0); ldx_i(0)
a.label('clr'); sta_absx(0x2000); inx(); bne('clr')
# VCE: 5MHz clock, palettes
lda_i(0); sta_abs(VCE)
lda_i(0); sta_abs(VCE+2); sta_abs(VCE+3)
ldx_i(0)
a.label('pal_loop')
lda_absx(0)  # patched below via label absx fixup trick: use ptr instead
# (placeholder replaced - see pal_copy)
a.buf = a.buf[:-3]
# palette copy via (ptr),y
a.op(0xA9, 'palette', 'imm_label_lo'); sta_z('ptr_lo')
a.op(0xA9, 'palette', 'imm_label_hi'); sta_z('ptr_hi')
ldy_i(0)
a.label('pal_loop2')
a.op(0xB1, V['ptr_lo'], 'zp')    # LDA (ptr),Y
sta_abs(VCE+4); iny()
a.op(0xB1, V['ptr_lo'], 'zp')
sta_abs(VCE+5); iny()
cpy = lambda v: a.op(0xC0, v, 'imm')
cpy(128); bne('pal_loop2')
# backdrop color also at sprite palette 0 entry 0 ($100)
lda_i(0x00); sta_abs(VCE+2)
lda_i(0x01); sta_abs(VCE+3)
lda_i(0x02); sta_abs(VCE+4)      # dark blue (B=2)
lda_i(0x00); sta_abs(VCE+5)
# VDC registers
vdc_reg(0x05, 0x0000)            # display off while loading
vdc_reg(0x06, 0)                 # RCR
vdc_reg(0x07, 0)                 # BGX
vdc_reg(0x08, 0)                 # BGY
vdc_reg(0x09, 0x0010)            # MWR: BAT 64x32
vdc_reg(0x0A, 0x0202)            # HSR
vdc_reg(0x0B, 0x041F)            # HDR: 256px wide
vdc_reg(0x0C, 0x0F02)            # VPR
vdc_reg(0x0D, 223)               # VDW: 224 lines
vdc_reg(0x0E, 3)                 # VCR
vdc_reg(0x0F, 0)                 # DCR
vdc_reg(0x13, 0x3000)            # SATB addr (sprites unused)
# upload tiles to VRAM $1000 via TIA
vdc_reg(0x00, 0x1000)            # MAWR
st0(0x02)
a.op(0xE3)                       # TIA src,dst,len
a.fixups.append((len(a.buf), 'abs', 'tiles')); a.dw(0)
a.dw(VDC+2); a.dw(0)             # len patched at end (tiles_len)
tile_len_pos = len(a.buf) - 2
# clear BAT (64x32) with blank tile 0x100
vdc_reg(0x00, 0x0000)
st0(0x02)
ldx_i(0); ldy_i(8)               # 8*256 = 2048 entries
a.label('bat_clr')
st1(0x00); st2(0x01)             # entry $0100
inx(); bne('bat_clr'); dey(); bne('bat_clr')
# PSG init: main vol, ch0 square-ish wave
lda_i(0xFF); sta_abs(PSG+1)
lda_i(0); sta_abs(PSG+0)
lda_i(0x40); sta_abs(PSG+4)      # wave write mode (dda bit resets index)
ldx_i(0)
a.label('wave_loop')
lda_absx(0); a.buf = a.buf[:-3]
a.op(0xBD, 'wave', 'label')      # LDA wave,X (abs fixup)
sta_abs(PSG+6); inx(); cpx_i(32); bne('wave_loop')
lda_i(0x00); sta_abs(PSG+4)
lda_i(0xFF); sta_abs(PSG+5)      # pan center
lda_i(0x5A); sta_z('rng')
jsr('show_title')
vdc_reg(0x05, 0x0088)            # BG on + vblank IRQ flag enable
jmp('main_loop')

# ---------------- helpers ----------------
# draw_tile: draw_x, draw_y, draw_tile (tile index low byte; tiles at $100+),
# draw_pal -> BAT entry = pal<<12 | $100 | tile
a.label('draw_tile')
lda_z('draw_y'); asl_a(); asl_a(); asl_a(); asl_a(); asl_a(); asl_a()  # y*64 low
clc(); adc_z('draw_x'); sta_z('tmp')
lda_z('draw_y'); lsr_a(); lsr_a(); sta_z('tmp2')   # y>>2 = high byte of y*64
st0(0x00)
lda_z('tmp'); sta_abs(VDC+2)
lda_z('tmp2'); sta_abs(VDC+3)
st0(0x02)
lda_z('draw_tile'); sta_abs(VDC+2)
lda_z('draw_pal'); asl_a(); asl_a(); asl_a(); asl_a(); ora_i(0x01); sta_abs(VDC+3)
rts()

# print string: txt ptr -> bytes of tile indices (font), 0xFF ends.
# str_x, str_y, str_pal set by caller.
a.label('print_str')
ldy_i(0)
a.label('ps_loop')
a.op(0xB1, V['txt_lo'], 'zp')
cmp_i(0xFF); beq('ps_done')
sta_z('draw_tile')
lda_z('str_x'); sta_z('draw_x')
lda_z('str_y'); sta_z('draw_y')
lda_z('str_pal'); sta_z('draw_pal')
jsr('draw_tile')
inc_z('str_x')
iny(); bra('ps_loop')
a.label('ps_done'); rts()

def print_at(label, x, y, pal):
    a.op(0xA9, label, 'imm_label_lo'); sta_z('txt_lo')
    a.op(0xA9, label, 'imm_label_hi'); sta_z('txt_hi')
    lda_i(x); sta_z('str_x'); lda_i(y); sta_z('str_y'); lda_i(pal); sta_z('str_pal')
    jsr('print_str')

# clear playfield rows 2..27 cols 0..31 (blank), keep border drawn by caller
a.label('clear_field')
lda_i(2); sta_z('draw_y')
a.label('cf_row')
lda_i(0); sta_z('draw_x')
a.label('cf_col')
lda_i(0); sta_z('draw_tile'); lda_i(0); sta_z('draw_pal')
jsr('draw_tile')
inc_z('draw_x'); lda_z('draw_x'); cmp_i(32); bne('cf_col')
inc_z('draw_y'); lda_z('draw_y'); cmp_i(28); bne('cf_row')
rts()

a.label('draw_border')
lda_i(0); sta_z('draw_x'); lda_i(1); sta_z('draw_y')
a.label('db_loop')
lda_i(6); sta_z('draw_tile'); lda_i(1); sta_z('draw_pal')
jsr('draw_tile')
inc_z('draw_x'); lda_z('draw_x'); cmp_i(32); bne('db_loop')
rts()

a.label('draw_ship')
lda_z('ship_x'); sta_z('draw_x'); lda_i(26); sta_z('draw_y')
lda_i(2); sta_z('draw_tile'); lda_i(2); sta_z('draw_pal'); jsr('draw_tile')
inc_z('draw_x'); lda_i(3); sta_z('draw_tile'); jsr('draw_tile')
inc_z('draw_x'); lda_i(4); sta_z('draw_tile'); jsr('draw_tile')
rts()
a.label('erase_ship')
lda_z('ship_x'); sta_z('draw_x'); lda_i(26); sta_z('draw_y')
lda_i(0); sta_z('draw_tile'); lda_i(0); sta_z('draw_pal'); jsr('draw_tile')
inc_z('draw_x'); jsr('draw_tile')
inc_z('draw_x'); jsr('draw_tile')
rts()

# score display: score_lo/hi = stars caught; show *10 as 4 digits at (7,0)
a.label('draw_score')
lda_z('score_lo'); sta_z('num_lo'); lda_z('score_hi'); sta_z('num_hi')
lda_i(7); sta_z('str_x')
# thousands..tens via repeated subtraction of 100,10,1 then '0'
for divisor, in [(100,), (10,), (1,)]:
    lda_i(0); sta_z('digit')
    a.label(f'ds_sub{divisor}')
    lda_z('num_lo'); sec(); sbc_i(divisor); sta_z('tmp')
    lda_z('num_hi'); sbc_i(0); bcc(f'ds_done{divisor}')
    sta_z('num_hi'); lda_z('tmp'); sta_z('num_lo')
    inc_z('digit'); bra(f'ds_sub{divisor}')
    a.label(f'ds_done{divisor}')
    lda_z('digit'); clc(); adc_i(16)   # font '0' tile = 16
    sta_z('draw_tile')
    lda_z('str_x'); sta_z('draw_x'); lda_i(0); sta_z('draw_y')
    lda_i(0); sta_z('draw_pal'); jsr('draw_tile')
    inc_z('str_x')
lda_i(16); sta_z('draw_tile')          # trailing 0 (score is x10)
lda_z('str_x'); sta_z('draw_x'); lda_i(0); sta_z('draw_y')
lda_i(0); sta_z('draw_pal'); jsr('draw_tile')
rts()

a.label('draw_lives')
lda_i(24); sta_z('draw_x')
ldx_i(0)
a.label('dl_loop')
lda_i(0); sta_z('draw_y')
cpx_i(0)  # placeholder, replaced logic below
a.buf = a.buf[:-2]
txa(); cmp_z('lives'); bcc('dl_heart')
lda_i(0); bra('dl_put')
a.label('dl_heart'); lda_i(5)
a.label('dl_put'); sta_z('draw_tile')
lda_i(3); sta_z('draw_pal')
jsr('draw_tile')
inc_z('draw_x'); inx(); cpx_i(3); bne('dl_loop')
rts()

a.label('beep')  # tmp = freq low, tmp2 = freq high, sound_t frames
lda_i(0); sta_abs(PSG+0)
lda_z('tmp'); sta_abs(PSG+2)
lda_z('tmp2'); sta_abs(PSG+3)
lda_i(0x9F); sta_abs(PSG+4)      # key on, vol 31
rts()

a.label('read_pad')
lda_z('pad_btn'); sta_z('pad_prev')
lda_i(1); sta_abs(PAD)
lda_abs(PAD); and_i(0x0F); eor_i(0x0F); sta_z('pad_dir')
lda_i(0); sta_abs(PAD)
lda_abs(PAD); and_i(0x0F); eor_i(0x0F); sta_z('pad_btn')
lda_i(3); sta_abs(PAD)
lda_i(1); sta_abs(PAD)
rts()

a.label('rand')
lda_z('rng'); asl_a(); bcc('rand_noxor'); eor_i(0x1D)
a.label('rand_noxor'); sta_z('rng')
rts()

# ---------------- screens ----------------
a.label('show_title')
lda_i(0); sta_z('state')
jsr('clear_field'); jsr('draw_border')
print_at('txt_title', 9, 6, 0)
print_at('txt_sub', 6, 9, 1)
print_at('txt_catch', 5, 13, 0)
print_at('txt_move', 5, 15, 0)
print_at('txt_press', 7, 19, 3)
print_at('txt_score', 1, 0, 0)
print_at('txt_lives', 18, 0, 0)
lda_i(0); sta_z('score_lo'); sta_z('score_hi')
lda_i(3); sta_z('lives')
jsr('draw_score'); jsr('draw_lives')
lda_i(14); sta_z('ship_x'); jsr('draw_ship')
rts()

a.label('start_game')
lda_i(1); sta_z('state')
lda_i(0); sta_z('score_lo'); sta_z('score_hi')
lda_i(3); sta_z('lives')
lda_i(14); sta_z('ship_x')
lda_i(10); sta_z('fall_rate'); sta_z('fall_t')
lda_i(30); sta_z('spawn_t')
ldx_i(0); lda_i(0)
a.label('sg_clr'); sta_zx(STAR_ON); inx(); cpx_i(4); bne('sg_clr')
jsr('clear_field'); jsr('draw_border')
jsr('draw_score'); jsr('draw_lives'); jsr('draw_ship')
rts()

a.label('game_over')
lda_i(2); sta_z('state')
print_at('txt_over', 10, 12, 3)
print_at('txt_press', 7, 16, 0)
lda_i(0x80); sta_z('tmp'); lda_i(0x02); sta_z('tmp2')
lda_i(30); sta_z('sound_t'); jsr('beep')
rts()

# ---------------- main loop ----------------
a.label('main_loop')
# wait vblank flag (status bit5), reading clears it
a.label('wait_vb')
lda_abs(VDC); and_i(0x20); beq('wait_vb')
inc_z('frame')
jsr('read_pad')
# sound timer
lda_z('sound_t'); beq('snd_done')
dec_z('sound_t'); bne('snd_done')
lda_i(0); sta_abs(PSG+0); lda_i(0); sta_abs(PSG+4)
a.label('snd_done')
lda_z('state'); cmp_i(1); beq('play_frame')
# title / game over: RUN or I (edge) starts
lda_z('pad_btn'); and_i(0x09); beq('main_loop')
lda_z('pad_prev'); and_i(0x09); bne('main_loop')
jsr('start_game')
jmp('main_loop')

a.label('play_frame')
# ship movement every 2 frames
lda_z('frame'); and_i(1); bne('move_done')
lda_z('pad_dir'); and_i(0x08); beq('chk_right')   # LEFT
lda_z('ship_x'); beq('move_done')
jsr('erase_ship'); dec_z('ship_x'); jsr('draw_ship'); bra('move_done')
a.label('chk_right')
lda_z('pad_dir'); and_i(0x02); beq('move_done')   # RIGHT
lda_z('ship_x'); cmp_i(29); bcs('move_done')
jsr('erase_ship'); inc_z('ship_x'); jsr('draw_ship')
a.label('move_done')
# spawn stars
dec_z('spawn_t'); bne('spawn_done')
lda_i(55); sta_z('spawn_t')
ldx_i(0)
a.label('spawn_find')
lda_zx(STAR_ON); beq('spawn_it')
inx(); cpx_i(4); bne('spawn_find'); bra('spawn_done')
a.label('spawn_it')
lda_i(1); sta_zx(STAR_ON)
jsr('rand'); and_i(0x1F); sta_zx(STAR_X)
lda_i(2); sta_zx(STAR_Y)
a.label('spawn_done')
# falling
dec_z('fall_t'); beq('fall_go'); jmp('fall_done'); a.label('fall_go')
lda_z('fall_rate'); sta_z('fall_t')
ldx_i(0)
a.label('star_loop')
lda_zx(STAR_ON); bne('star_live'); jmp('star_next'); a.label('star_live')
# erase old
lda_zx(STAR_X); sta_z('draw_x')
lda_zx(STAR_Y); sta_z('draw_y')
lda_i(0); sta_z('draw_tile'); lda_i(0); sta_z('draw_pal')
jsr('draw_tile')
# move down
lda_zx(STAR_Y); clc(); adc_i(1); sta_zx(STAR_Y)
cmp_i(26); bcc('star_draw')
# reached ship row: caught?
lda_zx(STAR_X); sec(); sbc_z('ship_x'); cmp_i(3); bcs('star_miss')
# caught
lda_i(0); sta_zx(STAR_ON)
inc_z('score_lo'); bne('caught_ok'); inc_z('score_hi')
a.label('caught_ok')
jsr('draw_score')
# speed up every 10 catches, min rate 4
lda_z('score_lo'); and_i(0x0F); cmp_i(10); bne('caught_beep')  # rough cadence
lda_z('fall_rate'); cmp_i(5); bcc('caught_beep'); dec_z('fall_rate')
a.label('caught_beep')
lda_i(0x40); sta_z('tmp'); lda_i(0x01); sta_z('tmp2')
lda_i(8); sta_z('sound_t'); jsr('beep')
jsr('draw_ship')
jmp('star_next')
a.label('star_miss')
lda_i(0); sta_zx(STAR_ON)
dec_z('lives'); jsr('draw_lives')
lda_i(0x00); sta_z('tmp'); lda_i(0x04); sta_z('tmp2')
lda_i(16); sta_z('sound_t'); jsr('beep')
jsr('draw_ship')
lda_z('lives'); beq('go_over'); jmp('star_next'); a.label('go_over')
jsr('game_over')
jmp('main_loop')
a.label('star_draw')
lda_zx(STAR_X); sta_z('draw_x')
lda_zx(STAR_Y); sta_z('draw_y')
lda_i(1); sta_z('draw_tile'); lda_i(0); sta_z('draw_pal')
jsr('draw_tile')
a.label('star_next')
inx(); cpx_i(4); beq('fall_done'); jmp('star_loop')
a.label('fall_done')
jmp('main_loop')

a.label('irq_stub'); rti()

# ---------------- data ----------------
# palette: 16 BG palettes x 16 colors, we use first 4 palettes (64 words = 128 bytes)
# color = GGGRRRBBB
def col(r, g, b): return (g << 6) | (r << 3) | b
palettes = [
    # pal0: backdrop, white, yellow, orange
    [col(0,0,2), col(7,7,7), col(7,6,0), col(7,3,0)] + [0]*12,
    # pal1: cyan border
    [col(0,0,2), col(0,6,7), col(0,3,5), col(7,7,7)] + [0]*12,
    # pal2: ship magenta/cyan
    [col(0,0,2), col(7,0,6), col(0,7,7), col(7,7,7)] + [0]*12,
    # pal3: green/red (hearts use color1=red)
    [col(0,0,2), col(7,0,1), col(0,7,2), col(7,7,7)] + [0]*12,
]
a.label('palette')
for pal in palettes:
    for c in pal:
        a.dw(c)
a.label('wave')
import math
for i in range(32):
    a.db(int(15.5 + 15.5 * math.sin(i / 32 * 2 * math.pi)))

# tiles: each 8x8, chars: '.'=0 '#'=1 'o'=2 'x'=3
def tile(rows):
    assert len(rows) == 8
    out = bytearray()
    planes = [[0]*8 for _ in range(4)]
    for y, row in enumerate(rows):
        assert len(row) == 8, row
        for x, ch in enumerate(row):
            v = {'.':0, '#':1, 'o':2, 'x':3}[ch]
            for p in range(4):
                if v & (1 << p):
                    planes[p][y] |= 0x80 >> x
    for y in range(8):
        out += bytes([planes[0][y], planes[1][y]])
    for y in range(8):
        out += bytes([planes[2][y], planes[3][y]])
    return bytes(out)

FONT = {
 '0':[".####...","#....#..","#...##..","#..#.#..","#.#..#..","##...#..","#....#..",".####..."],
 '1':["...#....","..##....",".#.#....","...#....","...#....","...#....","...#....",".#####.."],
 '2':[".####...","#....#..",".....#..","....#...","...#....","..#.....",".#......","######.."],
 '3':[".####...","#....#..",".....#..","..###...",".....#..",".....#..","#....#..",".####..."],
 '4':["....#...","...##...","..#.#...",".#..#...","######..","....#...","....#...","....#..."],
 '5':["######..","#.......","#####...",".....#..",".....#..",".....#..","#....#..",".####..."],
 '6':["..###...",".#......","#.......","#####...","#....#..","#....#..","#....#..",".####..."],
 '7':["######..",".....#..","....#...","...#....","...#....","..#.....","..#.....","..#....."],
 '8':[".####...","#....#..","#....#..",".####...","#....#..","#....#..","#....#..",".####..."],
 '9':[".####...","#....#..","#....#..","#....#..",".#####..",".....#..","....#...",".###...."],
 'A':[".####...","#....#..","#....#..","######..","#....#..","#....#..","#....#..","#....#.."],
 'B':["#####...","#....#..","#....#..","#####...","#....#..","#....#..","#....#..","#####..."],
 'C':[".####...","#....#..","#.......","#.......","#.......","#.......","#....#..",".####..."],
 'D':["####....","#...#...","#....#..","#....#..","#....#..","#....#..","#...#...","####...."],
 'E':["######..","#.......","#.......","#####...","#.......","#.......","#.......","######.."],
 'F':["######..","#.......","#.......","#####...","#.......","#.......","#.......","#......."],
 'G':[".####...","#....#..","#.......","#..###..","#....#..","#....#..","#...#...",".###.#.."],
 'H':["#....#..","#....#..","#....#..","######..","#....#..","#....#..","#....#..","#....#.."],
 'I':[".#####..","...#....","...#....","...#....","...#....","...#....","...#....",".#####.."],
 'J':["..#####.",".....#..",".....#..",".....#..",".....#..",".....#..","#....#..",".####..."],
 'K':["#....#..","#...#...","#..#....","###.....","#..#....","#...#...","#....#..","#....#.."],
 'L':["#.......","#.......","#.......","#.......","#.......","#.......","#.......","######.."],
 'M':["#....#..","##..##..","#.#.#.#.","#.#.#.#.","#....#..","#....#..","#....#..","#....#.."],
 'N':["#....#..","##...#..","##...#..","#.#..#..","#..#.#..","#...##..","#...##..","#....#.."],
 'O':[".####...","#....#..","#....#..","#....#..","#....#..","#....#..","#....#..",".####..."],
 'P':["#####...","#....#..","#....#..","#####...","#.......","#.......","#.......","#......."],
 'Q':[".####...","#....#..","#....#..","#....#..","#.#..#..","#..#.#..","#...#...",".##.##.."],
 'R':["#####...","#....#..","#....#..","#####...","#..#....","#...#...","#....#..","#....#.."],
 'S':[".####...","#....#..","#.......",".####...",".....#..",".....#..","#....#..",".####..."],
 'T':["######..","...#....","...#....","...#....","...#....","...#....","...#....","...#...."],
 'U':["#....#..","#....#..","#....#..","#....#..","#....#..","#....#..","#....#..",".####..."],
 'V':["#....#..","#....#..","#....#..","#....#..","#....#..","#....#..",".#..#...","..##...."],
 'W':["#....#..","#....#..","#....#..","#....#..","#.#.#.#.","#.#.#.#.","##..##..","#....#.."],
 'X':["#....#..",".#..#...","..##....","...#....","..##....",".#..#...","#....#..","#....#.."],
 'Y':["#....#..","#....#..",".#..#...","..##....","...#....","...#....","...#....","...#...."],
 'Z':["######..",".....#..","....#...","...#....","..#.....",".#......","#.......","######.."],
 ' ':["........"]*8,
 '!':["...#....","...#....","...#....","...#....","...#....","........","...#....","........"],
 '-':["........","........","........",".#####..","........","........","........","........"],
 '.':["........","........","........","........","........","........","...#....","...#...."],
}
CHAR_TILE = {}
tiles = []
tiles.append(tile(["........"]*8))                                    # 0 blank
tiles.append(tile(["...#....","...#....",".#####..","#######.",".#####..","..#.#...",".#...#..","........"]))  # 1 star
tiles.append(tile(["........","........","....oo..","...oooo.","..oooooo",".oo####o","oo######","oooooooo"]))  # 2 ship L
tiles.append(tile(["...##...","..####..","..#xx#..","..####..",".######.","########","########","oooooooo"]))  # 3 ship M
tiles.append(tile(["........","........","..oo....",".oooo...","oooooo..","o####oo.","######oo","oooooooo"]))  # 4 ship R
tiles.append(tile([".##..##.","########","########","########",".######.","..####..","...##...","........"]))  # 5 heart
tiles.append(tile(["########","#oooooo#","#o####o#","#o####o#","#o####o#","#o####o#","#oooooo#","########"]))  # 6 border
for i in range(7, 16):
    tiles.append(tile(["........"]*8))
for ch in '0123456789ABCDEFGHIJKLMNOPQRSTUVWXYZ !-.':
    CHAR_TILE[ch] = len(tiles)
    tiles.append(tile(FONT[ch]))

a.label('tiles')
tile_bytes = b''.join(tiles)
a.db(tile_bytes)
a.label('tiles_end')

def text_label(name, s):
    a.label(name)
    a.db(bytes([CHAR_TILE[c] for c in s] + [0xFF]))

text_label('txt_title', 'STAR CATCHER')
text_label('txt_sub', 'A POCKET RETRO HUCARD')
text_label('txt_catch', 'CATCH THE FALLING STARS')
text_label('txt_move', 'LEFT AND RIGHT TO MOVE')
text_label('txt_press', 'PRESS RUN TO PLAY')
text_label('txt_score', 'SCORE')
text_label('txt_lives', 'LIVES')
text_label('txt_over', 'GAME OVER')

code = a.resolve()
# patch TIA length
length = len(tile_bytes)
code = bytearray(code)
code[tile_len_pos] = length & 0xFF
code[tile_len_pos + 1] = (length >> 8) & 0xFF

rom = bytearray([0xFF] * 32768)
rom[0:len(code)] = code
# vectors at end of bank 0 ($FFF6 IRQ2, $FFF8 IRQ1, $FFFA TIQ, $FFFC NMI, $FFFE RESET)
vec = {'irq_stub': a.labels['irq_stub'], 'reset': a.labels['reset']}
for off, target in [(0x1FF6, vec['irq_stub']), (0x1FF8, vec['irq_stub']),
                    (0x1FFA, vec['irq_stub']), (0x1FFC, vec['irq_stub']),
                    (0x1FFE, vec['reset'])]:
    rom[off] = target & 0xFF
    rom[off + 1] = (target >> 8) & 0xFF
out = sys.argv[1] if len(sys.argv) > 1 else 'star-catcher.pce'
open(out, 'wb').write(rom)
print(out, len(rom), 'code', len(code), 'tiles', len(tiles))

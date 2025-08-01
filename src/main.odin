package main

import "core:fmt"
import "core:mem"
import gl "vendor:wasm/WebGL"


GlobalContext :: struct {
	data:    []f32,
	program: gl.Program,
	buffers: [dynamic]gl.Buffer,
}

garena: mem.Arena
gctx: GlobalContext

@(export)
allo_sound_mem :: proc(length: u32) {
	mem_allc := mem.arena_allocator(&garena)
	gctx.data = make([]f32, length, mem_allc)
}

@(export)
set_sound_mem :: proc(ptr: ^f32, length: u32) {
	mem.copy(raw_data(gctx.data), ptr, int(length))
}


@(export)
check_sound_mem :: proc() -> int {
	return len(gctx.data)
}

@(export)
clean_sound_mem :: proc() {
	delete(gctx.data)
	delete(gctx.buffers)
}

// @(export)
// step :: proc(delta_time: f64) -> (keep_going: bool = true) {

// 	return
// }


draw :: proc() {
	// rectangle shape
	rect_vect: [][2]f32 = {{-1, -1}, {-1, 1}, {+1, +1}, {+1, -1}}
	idxs: [][3]u16 = {{0, 1, 2}, {0, 2, 3}}
	color: [4]f32 = {1.0, 0.0, 0.0, 1.0}

	// position buffer
	{
		position_buffer := gl.CreateBuffer()
		gl.BindBuffer(gl.ARRAY_BUFFER, position_buffer)
		gl.BufferData(
			gl.ARRAY_BUFFER,
			len(rect_vect) * size_of(rect_vect[0]),
			raw_data(rect_vect),
			gl.STATIC_DRAW,
		)

		append(&gctx.buffers, position_buffer)
	}

	// idx buffer
	{
		idx_buffer := gl.CreateBuffer()
		gl.BindBuffer(gl.ELEMENT_ARRAY_BUFFER, idx_buffer)
		gl.BufferData(
			gl.ELEMENT_ARRAY_BUFFER,
			len(idxs) * size_of(idxs[0]),
			raw_data(idxs),
			gl.STATIC_DRAW,
		)
		append(&gctx.buffers, idx_buffer)
	}

	gl.UseProgram(gctx.program)

	{
		loc := gl.GetAttribLocation(gctx.program, "a_position")
		gl.BindBuffer(gl.ARRAY_BUFFER, gctx.buffers[0])
		gl.EnableVertexAttribArray(loc)
		gl.VertexAttribPointer(loc, 2, gl.FLOAT, false, 0, 0)
	}

	{
		loc := gl.GetUniformLocation(gctx.program, "u_color")
		gl.Uniform4fv(loc, color)
	}

	gl.BindBuffer(gl.ELEMENT_ARRAY_BUFFER, gctx.buffers[1])
	gl.DrawElements(gl.TRIANGLES, 6, gl.UNSIGNED_SHORT, nil)
	// gl.DrawElementsInstanced(gl.TRIANGLES, 2, gl.UNSIGNED_SHORT, 0, 1)
}

main :: proc() {
	fmt.println(("hello from odin..."))

	ok: bool

	ok = gl.CreateCurrentContextById("displayCanvas", gl.DEFAULT_CONTEXT_ATTRIBUTES)
	assert(ok, "Err at creating curr context by id")

	ok = gl.SetCurrentContextById("displayCanvas")
	assert(ok, "Err at setting context")


	arena_mem := make([]byte, 2048)
	defer delete(arena_mem)
	mem.arena_init(&garena, arena_mem)

	gctx.program, ok = gl.CreateProgramFromStrings({vertex_shader}, {frag_shader})
	assert(ok, "Err at creating program...")

	gl.ClearColor(1, 1, 0, 1)
	gl.Clear(gl.COLOR_BUFFER_BIT)

	draw()
}

vertex_shader := `
precision mediump float;
attribute vec2 a_position;
// attribute mat4 a_matrix;

void main(){
	gl_Position = vec4(a_position, 0, 1);
}
`


frag_shader := `
precision mediump float;
uniform vec4 u_color;

void main(){
	gl_FragColor = u_color;
}
`

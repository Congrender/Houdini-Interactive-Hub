// English for phase 1 lessons (lessons1.js). Keys = lesson id. Quiz items keep the answer index from the Vietnamese file.
export default {
  "giao-dien": {
    title: "Getting to know the interface: Viewport, Network, Parameters",
    goals: ["Recognise the three main work areas and what each is for", "Navigate the camera in the viewport", "Add nodes with the Tab menu and change pane types"],
    concept: [
      "The Houdini window is split into panes. Each pane can change type from the menu at its tab corner or with Alt + a number. The default layout is the “Build” desktop: Scene View (the 3D viewport) on the left, Parameters top right, Network Editor bottom right.",
      "The biggest difference from other apps: everything you do in the viewport is recorded as nodes in the Network Editor. Close the file, open it again, and you can still go back and change the very first step.",
    ],
    persona: {
      new: "Think of the Network Editor as a recipe where each node is one step. The viewport is the finished dish you can see.",
      switch: [["Blender", "Geometry Nodes editor + Properties"], ["Maya", "Node Editor + Attribute Editor"], ["C4D", "Object Manager + Attribute Manager"]],
    },
    steps: [
      { t: "Open the Build desktop", d: "Choose the Build desktop in the top bar. You will see Scene View, Parameters and the Network Editor." },
      { t: "Navigate the viewport", d: "Hold Space (or Alt) and drag with the left mouse to tumble, middle mouse to track, right mouse or the wheel to dolly. Space + H returns to the home view." },
      { t: "Create your first object", d: "Point at the Network Editor at /obj level, press Tab, type “geo”, press Enter to place a Geometry node. Press Enter (or I) to go inside." },
      { t: "Add a node with Tab", d: "Inside the subnetwork, press Tab, type “box”, press Enter. A box appears in the viewport." },
      { t: "Read the Parameters pane", d: "Select the box node and change Size and Center in Parameters. The viewport updates instantly." },
      { t: "Change pane type", d: "Point at a pane and press Alt + 4 to turn it into a Tree View, Alt + 2 to return to the Network Editor. Alt + 1 Scene View, Alt + 3 Parameters." },
    ],
    tips: ["Press P in the Network Editor for a floating parameter panel right next to the node, so you don’t have to look across to another pane.", "Ctrl + Alt + Shift + click an interface button to open it in the hotkey editor."],
    exercise: { task: "Create a Geometry node named “chair”; inside, build a Box and a Tube. Arrange them so the tube sits under the box like a chair leg.", hints: ["Use the Tube’s Center Y to move it", "Merge combines the two shapes"], check: ["The network has a Box, a Tube and a Merge", "The (blue) display flag is on the Merge"] },
    quiz: [
      { q: "To tumble the camera in the viewport, which key do you hold while dragging with the left mouse?", options: ["Ctrl", "Space", "Shift", "Tab"], why: "Space (or Alt) switches temporarily to the view tool; the left mouse tumbles." },
      { q: "Which key opens the menu for adding nodes?", options: ["Enter", "Tab", "N", "A"], why: "The Tab menu is the doorway to every node and tool." },
      { q: "What does Alt + 3 turn the pane under the pointer into?", options: ["Scene View", "Network Editor", "Parameters", "Textport"], why: "Alt+1 Scene View, Alt+2 Network, Alt+3 Parameters." },
    ],
  },
  "mang-node": {
    title: "Node networks, wires and flags",
    goals: ["Understand how data flows through wires", "Use the four flags: Display, Render, Template, Bypass", "Know when a node “cooks”"],
    concept: [
      "Each node takes data at its input on top, processes it, and passes it out of its output at the bottom. A network is a chain of such steps; you can branch, merge branches and try ideas side by side.",
      "Flags are the buttons on a node’s body. Display (blue) decides which node the viewport shows. Render (purple) decides what gets rendered. Template shows a faint reference. Bypass (yellow) disables the node so data passes straight through. The hotkeys sit next to each other, Q W E R T, so your hand stays in one place.",
      "Houdini only recomputes (cooks) a node when it has to: when a parameter changes, an input changes, or a displayed node further down asks for the result.",
    ],
    persona: {
      new: "Change the amount of flour in step 1 and the whole cake updates — no starting over. That is “procedural”.",
      switch: [["Blender", "A modifier stack that can branch"], ["Maya", "Construction history that is never deleted"], ["C4D", "Nested generators/deformers"]],
    },
    steps: [
      { t: "Wire nodes", d: "Drag from the output (bottom dot) of one node to the input (top dot) of another. Right-click an output dot to insert a new node right after it." },
      { t: "Set the Display flag", d: "Point at a node and press R. The viewport shows the result up to that node — the fastest way to check each step." },
      { t: "Template to compare", d: "Point at an earlier node and press E: the old shape shows faintly, so you can compare before and after." },
      { t: "Bypass", d: "Point at a node and press Q or B to switch its effect off temporarily. Press again to switch it back on." },
      { t: "Cut wires", d: "Hold Y and drag a line across a wire." },
      { t: "Tidy up", d: "Hold A and drag upward on a node to stack the nodes above it into a neat column." },
    ],
    tips: ["Put a Null named OUT at the end of every network and keep the display flag there. Other nodes that reference OUT won’t break when you insert steps.", "Middle-click a node to open Node Info: cook time, point count, warnings."],
    exercise: { task: "Box → PolyBevel → Null (OUT). Use R and E to compare the box before and after bevelling, then bypass PolyBevel.", hints: ["Display on OUT, Template on the Box"], check: ["You can see the faint Box overlapping the bevelled shape", "Bypass makes the edges sharp again"] },
    quiz: [
      { q: "In the Network Editor, what does R do to the node under the pointer?", options: ["Rotates the node", "Sets the Display flag", "Renames it", "Renders right away"], why: "R is the Display flag; T is Render; E is Template; Q/B is Bypass." },
      { q: "What colour is a bypassed node?", options: ["Red", "Blue", "Yellow", "Purple"], why: "The bypass flag lights up yellow; red means an error." },
      { q: "Why end a network with a Null named OUT?", options: ["Faster renders", "A fixed anchor for references", "It is required", "Less memory"], why: "Inserting nodes above it doesn’t change the path other places are using." },
    ],
  },
  "thanh-phan-hinh-hoc": {
    title: "Points, Vertices, Primitives & Detail",
    goals: ["Tell the four geometry levels apart", "Read the Geometry Spreadsheet", "Understand why UVs/normals can split at seams"],
    concept: [
      "A point is a position in space. A primitive is one “piece” of geometry: a polygon, a curve, a volume, a packed primitive… A primitive doesn’t hold points directly; it holds vertices, and each vertex refers to a point.",
      "Thanks to that in-between vertex level, two neighbouring faces can share a point (a connected shape) yet still have their own UVs or normals at each corner. Detail is the whole-geometry level — where shared information such as an asset name or frame number lives.",
    ],
    persona: {
      new: "Points are pins on a corkboard; a primitive is a rubber band stretched between pins; a vertex is where the band loops around a pin.",
      switch: [["Blender", "Vertex ≈ Point; Face ≈ Primitive; Face Corner ≈ Vertex"], ["Maya", "Vertex ≈ Point; Face ≈ Primitive; Vertex-face ≈ Vertex"], ["C4D", "Point ≈ Point; Polygon ≈ Primitive"]],
    },
    steps: [
      { t: "Make a small Grid", d: "A Grid with Rows = Columns = 3. You get 9 points, 4 primitives and 16 vertices." },
      { t: "Open the Geometry Spreadsheet", d: "Change a pane to Geometry Spreadsheet (or the Details view tab). The buttons at the top switch between Points, Vertices, Primitives and Detail." },
      { t: "Show numbers", d: "In the viewport, turn on point/primitive numbers in the right-hand toolbar to see @ptnum and @primnum." },
      { t: "Select by level", d: "Press 2 to select points, 3 edges, 4 primitives, 5 vertices. Select one face and see how many vertices it has." },
      { t: "Split and fuse", d: "Add a Facet with Unique Points: every face gets its own points. Fuse merges coincident points back together." },
    ],
    tips: ["A packed primitive holds a whole piece of geometry inside but counts as one primitive — the key to working with millions of copies.", "A volume is a primitive too: a block of voxels inside a single primitive."],
    exercise: { task: "Create a Circle with 12 divisions as a closed polygon. Note the number of points, vertices and primitives. Then apply Facet › Unique Points to a Box and compare the point count before and after.", hints: ["A Box has 8 points; after Unique Points it has 24"], check: ["You understand why the point count goes up while the primitive count stays the same"] },
    quiz: [
      { q: "How many vertices does a triangle polygon have?", options: ["1", "3", "6", "Depends on the points"], why: "Each corner is a vertex that refers to a point." },
      { q: "Which attribute belongs at the Detail level?", options: ["Each point’s position", "Each face’s colour", "A shared asset name", "UVs per corner"], why: "Detail holds data shared by the whole geometry." },
      { q: "Which key selects primitives in the viewport?", options: ["2", "3", "4", "5"], why: "1 object, 2 point, 3 edge, 4 primitive, 5 vertex." },
    ],
  },
  "thuoc-tinh": {
    title: "Attributes: @P, @Cd, @N, @pscale, @orient",
    goals: ["Know the attributes with special meaning", "Create, edit and promote attributes", "Use attributes to drive nodes further down"],
    concept: [
      "An attribute is named data attached to points, vertices, primitives or the detail. Houdini already understands some names: @P position, @N normal, @Cd colour, @Alpha opacity, @uv texture coordinates, @v velocity, @pscale and @orient for the size/orientation of copies, @id a stable identity for particles.",
      "Houdini’s power comes from nodes upstream “writing” attributes and nodes downstream “reading” them. For example, Scatter spreads points, Attribute Randomize writes @pscale, then Copy to Points reads @pscale to size each copy.",
    ],
    persona: {
      new: "Each point is like a student with an info card: position, shirt colour, height. Later nodes read the card to know what to do.",
      switch: [["Blender", "Named Attributes in Geometry Nodes"], ["Maya", "Per-vertex data, Color Sets"], ["C4D", "Vertex Maps, Fields"]],
      tech: "// Colour by height, random size\nfloat h = fit(@P.y, -1, 1, 0, 1);\n@Cd = set(h, 0.3, 1 - h);\nf@pscale = fit01(rand(@ptnum), 0.5, 1.5);",
    },
    steps: [
      { t: "Add colour", d: "Sphere → Color. Set Class: Point and Color Type: Random. Open the Geometry Spreadsheet and look at the Cd[0..2] columns." },
      { t: "Create your own attribute", d: "Attribute Create: Name “height”, Class Point, Type Float. Or use an Attribute Wrangle: f@height = @P.y;" },
      { t: "Promote", d: "Attribute Promote: move Cd from Point to Primitive (averaged) — each face gets one flat colour." },
      { t: "Copy attributes", d: "Attribute Transfer copies Cd from one object to another by distance." },
      { t: "Visualise", d: "Use a visualizer (the eye icon in the viewport side bar) to colour by any numeric attribute." },
    ],
    tips: ["The prefix in VEX sets the type: f@ float, i@ int, v@ vector, s@ string, p@ quaternion, 4@ matrix.", "A vertex attribute wins over a point attribute with the same name (e.g. uv, N) — handy for hard edges."],
    exercise: { task: "Grid 20×20 → an Attribute Wrangle that writes @Cd from the distance to the origin, then Attribute Promote to Primitive.", hints: ["float d = length(@P);", "@Cd = chramp('color', d / 5);"], check: ["The colour changes gradually from the centre outward", "After Promote each cell has one flat colour"] },
    quiz: [
      { q: "Which attribute does Copy to Points use to scale copies?", options: ["@scale", "@pscale", "@size", "@radius"], why: "@pscale (float) scales uniformly; @scale (vector) scales per axis." },
      { q: "In VEX, what does v@ mean?", options: ["Vertex", "A 3-component vector", "Volume", "Visible"], why: "v@ declares a vector attribute." },
      { q: "Which node moves an attribute from points to primitives?", options: ["Attribute Transfer", "Attribute Promote", "Attribute Copy", "Attribute Swap"], why: "Promote changes the level; Transfer copies between two objects." },
    ],
  },
  "nhom": {
    title: "Groups & selecting components",
    goals: ["Create groups by different criteria", "Use pattern syntax in the Group field", "Limit a node’s effect with a group"],
    concept: [
      "A group is a named subset of points, primitives, edges or vertices. Almost every node has a Group field at the top of its parameters: only elements in the group are affected.",
      "The Group field accepts several kinds of syntax: a group name, a number range (0-10), an exclusion (^top), an attribute expression (@P.y>0, @Cd.r>0.5), or several conditions separated by spaces.",
    ],
    persona: {
      new: "A group is like highlighting part of a page: only the highlighted part gets edited.",
      switch: [["Blender", "Vertex Group / Face Set"], ["Maya", "Selection Set / Component set"], ["C4D", "Polygon/Point Selection Tag"]],
      tech: "// Group Expression: faces pointing up\n@N.y > 0.7\n// VEX: create a group yourself\nif (@P.y > 0) setprimgroup(0, 'top', @primnum, 1);",
    },
    steps: [
      { t: "Select by hand", d: "In the viewport press 4, select a few faces on a Box, then press Tab › Group. A Group node is created with the list of numbers." },
      { t: "Group by region", d: "Group › turn on Keep in Bounding Regions and drag a bounding box to select the elements inside." },
      { t: "Group by direction", d: "Group › Keep by Normals: selects faces whose normals point close to a direction." },
      { t: "Expressions", d: "A Group Expression with @P.y>0 selects everything above the ground." },
      { t: "Use the group", d: "PolyExtrude with Group = the group you just made; Blast to delete the group." },
    ],
    tips: ["An edge group is not a primitive group; some nodes only accept point/primitive groups.", "Click the arrow next to the Group field to reselect directly in the viewport."],
    exercise: { task: "On a Sphere, select every face pointing up (N.y > 0.5) and extrude them by 0.2 with PolyExtrude.", hints: ["A Normal node first, to get @N", "Group Expression on Primitives"], check: ["Only the top half of the sphere is extruded"] },
    quiz: [
      { q: "In the Group field, what does “^top” mean?", options: ["Only the top group", "Everything except the top group", "The topmost group", "Rename top"], why: "The ^ sign excludes." },
      { q: "Which node quickly deletes the elements in a group?", options: ["Blast", "Clip", "Split", "Fuse"], why: "Blast deletes (or keeps, with Delete Non Selected)." },
      { q: "Which syntax selects points with positive y?", options: ["P.y>0", "@P.y>0", "$P>0", "y>0"], why: "Attribute expressions start with @." },
    ],
  },
  "tham-so-bieu-thuc": {
    title: "Parameters, expressions & channel references",
    goals: ["Write expressions in parameter fields", "Reference values between nodes", "Add your own spare parameters"],
    concept: [
      "A parameter field can hold a fixed number, keyframes, an HScript expression or Python. The variables $F (current frame), $T (seconds) and $FF (fractional frame) let you create motion without keys.",
      "ch(\"path/parm_name\") reads the value of another parameter. Right-click › Copy Parameter, then Paste Relative References makes a quick link. Spare parameters let you add your own sliders to any node, and a Multiparm is a list of parameters you can add to or remove from.",
    ],
    persona: {
      new: "Instead of typing a fixed number, you write “half the height of that box”. When the box changes, this number follows.",
      switch: [["Blender", "Drivers"], ["Maya", "Expressions / Connection Editor"], ["C4D", "XPresso"]],
      tech: "# Rotate Y field\n$F * 3\n# Reference\nch(\"../box1/sizey\") * 0.5\n# Python expression\nhou.frame() % 24",
    },
    steps: [
      { t: "Motion with $F", d: "In a Transform, type $F*3 in Rotate Y. Press play: the object spins steadily with no keyframes." },
      { t: "Reference", d: "Box1 › right-click Size Y › Copy Parameter. In the Transform › Translate Y › Paste Relative References." },
      { t: "Ladder", d: "Middle-click a number field to open the ladder and drag sideways to change the value in steps. H22: while editing, ↑/↓ raise/lower the digit under the cursor." },
      { t: "Spare parameter", d: "The gear at the corner of the parameter pane › Edit Parameter Interface, drag in a Float to get your own slider." },
      { t: "See the expression", d: "A field with an expression turns blue; click its label to switch between the value and the formula." },
    ],
    tips: ["A relative path ../ is better than an absolute /obj/... because it doesn’t break when the parent network is renamed.", "A red expression means an error; middle-click the node to read it."],
    exercise: { task: "Make a Sphere that always sits exactly on top of a Box, even when you change the Box’s Size Y.", hints: ["Translate Y = ch('../box1/sizey')/2 + the sphere radius"], check: ["Drag Size Y and the sphere follows"] },
    quiz: [
      { q: "What is $F?", options: ["The current frame number", "A file number", "The constant Pi", "Time in seconds"], why: "$F is the frame; $T is seconds." },
      { q: "Which function reads another node’s parameter?", options: ["get()", "ch()", "par()", "ref()"], why: "ch() returns a channel/parameter value." },
      { q: "What is a spare parameter?", options: ["A hidden backup parameter", "A parameter you add to a node yourself", "A broken parameter", "A render parameter"], why: "You add it through Edit Parameter Interface." },
    ],
  },
  "keyframe": {
    title: "Keyframes, the playbar & animation curves",
    goals: ["Set and edit keyframes", "Use the playbar", "Shape curves in the Animation Editor"],
    concept: [
      "A keyframe records a parameter’s value at a frame; Houdini interpolates in between. A keyed parameter field turns green, and darker on a frame that has a key.",
      "The Animation Editor (Alt + 6) shows the value curve over time. The slope (tangent) decides whether motion speeds up, slows down or stays even. Besides keys, you can use expressions or CHOPs for procedural motion.",
    ],
    persona: {
      new: "A key is a “snapshot” of the position at one moment. Houdini draws the in-between pictures for you.",
      switch: [["Blender", "Dope Sheet / Graph Editor"], ["Maya", "Graph Editor / Time Slider"], ["C4D", "Timeline / F-Curve"]],
    },
    steps: [
      { t: "Set a key", d: "At frame 1, Alt + click the Rotate Y label (or select the handle and press K). Go to frame 48, change the value and set another key." },
      { t: "Playbar", d: "Up/down arrows: play forward/backward; left/right: step one frame; Ctrl + ↑ jumps to the first frame." },
      { t: "Auto-key", d: "Alt + K turns on auto-key: every change on a handle sets a key." },
      { t: "Edit the curve", d: "Alt + 6 opens the Animation Editor; select keys and change the tangent type (ease in/out, linear)." },
      { t: "Cycle", d: "Use the cycle() expression or the Channels menu to loop an animation." },
    ],
    tips: ["Shift + T/R/E keys only the handle’s translate/rotate/scale.", "The Animation toolbar (H20+) lets you adjust keys quickly right below the viewport."],
    exercise: { task: "Make a ball bounce 3 times in 72 frames, slowing at the top and speeding up as it falls.", hints: ["Key Translate Y at the tops and bottoms", "Linear tangents at the bottom give a sharp bounce"], check: ["The ball is slow at the top and fast at the bottom"] },
    quiz: [
      { q: "Which key sets a keyframe on the selected handle?", options: ["K", "F", "S", "Alt+S"], why: "K sets a key; Alt+K turns on auto-key." },
      { q: "How do you open the Animation Editor?", options: ["Alt + 2", "Alt + 6", "Alt + 8", "F6"], why: "Alt+6 is the Animation Editor." },
      { q: "What does → do on the playbar?", options: ["Play", "Go to the next frame", "Jump to the end", "Set a key"], why: "← → step one frame; ↑ ↓ play forward/backward." },
    ],
  },
};

<!--
  Englische Anleitung (public/manual.html), Gegenstück zu docs/anleitung.md. Inhalt und Aufbau wie dort;
  bei jeder Änderung an der deutschen Anleitung hier mitziehen. Begriffe wie in der englischen Oberfläche.
  Nach Änderungen: „npm run docs“. Bilder (englische Oberfläche) liegen in public/anleitung/en/.
-->

# Manual

With the osVAC neo Kit you put together adapters for the osVAC neo dust extraction system yourself and download them as a file for your 3D printer. You don't need a CAD program: you make your choices, enter a few sizes and see the result straight away in the 3D preview.

This manual shows step by step how it works and explains every setting. Use the table of contents to jump straight to the adapter you want to build.

[[INHALT]]

## How the app is laid out {#layout}

![The app at a glance](anleitung/en/uebersicht.webp)

1. **The four steps.** Every adapter is made in four steps: *Connection* (what kind of adapter), *Sizes* or *Layout* (the dimensions), *Fit* (how tightly everything sits) and *Download*. You can click on a step at any time to jump back.
2. **Settings.** The settings of the current step are on the right.
3. **Adapter name.** At the top left is the name the file is saved under, e.g. *M32F32* for plug 32 to coupling 32. Below it is the type of adapter.
4. **View.** *Section* cuts the model open in the middle so you can see inside. Click it again to turn it off. It has no effect on the download. *Print aid* shows or hides the small helper parts. *Reset view* turns the model back to its starting position. With the mouse you rotate the model (left button), move it (right button) and zoom (mouse wheel).
5. **Calculation status.** Shows whether the app is calculating, whether the adapter is finished (*Ready to download*) or whether something is still missing.
6. **Sizes and material.** Height, largest diameter and roughly how much filament (PETG) the print needs.
7. **Next.** Takes you to the next step.
8. **Manual.** Opens this manual in its own window.
9. **Light or dark.** The moon button switches to [dark mode](#appearance), the sun back to light. The app remembers your choice.
10. **Language.** The flag shows the current language. One click switches between English and German (see [Appearance and language](#appearance)).

> Tip: The app saves your inputs automatically in the browser or the program. When you close it and open it again, everything is still there. **Start over** (at the bottom of the *Connection* step, once you have changed something) resets everything. The print bed and finished files are kept.

### What the letters mean {#terms}

- **Plug (M)** – the part that is pushed *into* something (M for *male*). It has small lugs on the outside for the bayonet lock.
- **Coupling (F)** – the part a plug is pushed *into* (F for *female*). A short twist and the plug is locked.
- **Hose (H)** – a thread that the suction hose is screwed onto (H for *hose*).
- **The number** after it is the inner diameter in millimetres. So *M32F36* is a plug with 32 mm to a coupling with 36 mm. Most devices and hoses use 32 mm.
- **Port** – the round pipe stub on a machine (saw, sander, vacuum) that the hose goes onto.
- **Clearance** – the small gap between two parts that should fit into each other. More clearance: goes together more easily, sits more loosely. Less clearance: sits tighter.
- **Print aid** – a small helper part (white in the preview) that the plug stands on while printing. It is broken off after printing.
- **Swivel ring** – a ring that is printed in place and then turns freely, e.g. so that the hose doesn't twist.

## Step 1: Choose the connection {#connection}

In the first step you choose what kind of adapter you need. The types are sorted by purpose.

![The “Connection” step with all adapter types](anleitung/en/verbindung.webp){klein}

- **osVAC neo to osVAC neo:** [Plug ↔ coupling](#plug-coupling) connects two sizes. *Coupling only* and *Plug only* are just the lock, e.g. for building into your own designs.
- **To the hose:** [Coupling ↔ hose and Plug ↔ hose](#hose) – to screw onto the suction hose. [Hose ↔ hose](#connector) connects two hoses, optionally with an outlet for a power cable.
- **To a machine:** [Coupling → port and Plug → port](#port) – for a machine with a round port that you measure yourself.
- **Custom layout:** [Freeform](#freeform) – an adapter made of blocks, e.g. for rectangular outlets, bends, branches or machines with an unusual shape.
- **Accessories:** [Nozzle](#nozzle), [Air bleed valve](#air-bleed), [Blast gate](#blast-gate), [Swivel release tool](#release-tool), [Closing cap](#cap), [Drill dust catcher](#drill-dust), [Suction arm](#suction-arm), [Floor sweep](#floor-sweep) and [Docks and holders](#holders).
- **Magnetic quick coupling Ø100:** [adapter and coupling for 100 mm hoses](#magnet) held together by printed-in magnets, also with [smaller hoses](#magnet-hose) or [coupling/plug](#magnet-osvac). A system of its own for machines with 100 mm ports.

Many cards show a short name on the right, e.g. *MxxFyy* for *Plug ↔ coupling*. The letters say what is at the ends (see [What the letters mean](#terms)); *xx* and *yy* stand for the diameters you choose in the next step. The file is later named after this short name, e.g. *osVAC neo M32F36*.

## Plug ↔ coupling {#plug-coupling}

The simplest adapter: it connects two osVAC neo parts, e.g. a hose with coupling 36 and a machine with plug 32.

### Sizes

![Sizes for plug and coupling](anleitung/en/groessen-stecker-kupplung.webp){klein}

Choose a diameter each for the **Coupling (F)** and the **Plug (M)**. The buttons 25 to 50 are the usual sizes. Type other values into the field on the right (from 15 to 60 mm, also with decimals, e.g. 34.5).

*Coupling only* and *Plug only* have just the one field.

### Fit

![Fit: clearance between plug and coupling](anleitung/en/passung-stecker-kupplung.webp){klein}

**Clearance between plug and coupling:** the default is 0.2 mm. If the plug is too tight after printing, set more clearance. If it wobbles, less. The question mark next to the name shows a short explanation.

> Tip: The first time, print an adapter with the default value and try it out. Only if it doesn't fit well is it worth changing the fit. With the [print bed](#print-bed) you can print several variants at once.

What happens next is described under [Download](#download).

## Hose adapters {#hose}

*Coupling ↔ hose* (FxxHyy) and *Plug ↔ hose* (MxxHyy) are screwed onto the suction hose. The hose part sits in a **swivel ring**: it turns freely so the hose doesn't twist while you work.

![Coupling ↔ hose in the preview](anleitung/en/schlauch-vorschau.webp)

### Sizes

![Sizes for the hose adapter](anleitung/en/groessen-schlauch.webp){klein}

- **Coupling (F)** or **Plug (M):** the osVAC neo side.
- **Hose (H):** the inner diameter of the hose. Measure it inside or check your vacuum's specifications. Many hoses have 32 or 36 mm.
- **Left-hand or right-hand thread:** the default is *Left-hand thread* as in the original. Depending on the manufacturer, the wire spiral in the hose may also be wound the other way. Hold the hose upright and look at the spiral from outside: if it rises to the left, it is a left-hand thread; to the right, a right-hand thread. The choice also applies to the [air bleed valve](#air-bleed); with a right-hand thread, “Right-hand thread” appears in the file name.
- **Pitch:** the distance from one turn of the spiral to the next. Best measured over ten turns and divided by ten. The default is 5 mm as in the original; you can set up to 16 mm. With a larger pitch the app makes the thread rib wider so that it fills the groove of the hose, and the hose part longer so that at least 2.5 turns engage (at 12.8 mm it is 16.5 mm longer). This choice, too, applies to the air bleed valve and appears in the file name.
- **Thread:** below the hose field are the diameters of the thread. The thread is slightly conical, wider at the entry than at the back. The hose fits if its **outer diameter** is no larger than the *thread root at the entry*. Hoses with the same inner diameter often differ in thickness on the outside: if yours is too thick, set a slightly larger value for *Hose (H)*.
- **Hose can turn (swivel ring)** (both hose adapters and the air bleed valve, each on its own): on by default. Without the tick the hose part is fixed: a solid piece without a gap replaces the swivel ring. The hose can then no longer turn in the adapter and turns along when you lock it on the machine. Hold the adapter, not the hose, when doing so: otherwise the hose can unscrew from the thread, depending on the direction. The swivel settings in *Fit* disappear, and the file name gets “without swivel”.
- **Kink guard at the hose end** (coupling ↔ hose and air bleed valve, each on its own): on by default; as in the original, a flared sleeve below the thread keeps the hose from kinking at the adapter so easily. Without it the adapter is about 20 mm shorter and the thread ends at the bottom as on *Plug ↔ hose* (which has no kink guard). The file name then gets “without kink guard”.

### Fit

![Fit for the hose adapter](anleitung/en/passung-schlauch.webp){klein}

- **Clearance between plug and coupling:** as for [Plug ↔ coupling](#plug-coupling).
- **Swivel ring:** the default is *Print-optimised*, a shape of its own: all surfaces that face down during printing are at least 45° steep, and nothing hangs flat over a gap. Only the narrow tip of one ring starts in mid-air, 0.65 mm above the other. That way the ring turns right after printing, even with PETG. The ring on the coupling or housing sits inside, the ring on the hose part lies over it on the outside like a sleeve. The hose adapter with coupling becomes 0.5 mm longer. It does not fit together with spare parts of the original. *As original* has the osVAC neo shape; choose it if you want to swap parts with the original.
- **Clearance at the swivel ring:** the ring is printed in place. If the clearance is too small, it sticks. The default is 0.3 mm as in the original. With the print-optimised swivel ring the value applies to the two vertical sealing faces; at the slopes the gap is 0.15 mm wider, at least 0.45 mm (clearance at most 0.5 mm). If the ring is stuck after printing, the [swivel release tool](#release-tool) helps.
- **Wall thickness:** 9 mm instead of 7 mm makes the coupling sturdier; it then becomes 4 mm thicker on the outside.

> Note: After printing, turn the hose part once against the coupling or housing. The print-optimised swivel ring comes loose with a slight jerk. The ring in the original shape often needs force; if it is really stuck, the [swivel release tool](#release-tool) helps.

## Hose ↔ hose {#connector}

Firmly connects two hoses, also of different sizes. With the **cable outlet**, the power cable of a tool can run inside the hose, as in the hose sets of some sanders: it then no longer dangles beside the hose.

![Hose ↔ hose in the preview](anleitung/en/verbinder-vorschau.webp)

A complete hose set consists of: vacuum, short piece of hose, **connector** (cable goes in), long hose with the cable inside, **connector** (cable comes out), short piece of hose, tool. Both connectors are the same part, just fitted the other way round. If the short hoses differ in size, download a separate file for each end.

![Sizes for the hose connector](anleitung/en/verbinder.webp){klein}

- **With outlet for a power cable:** turn off for a plain hose connector.
- **Cable Ø:** 5 to 10 mm. The outlet is 0.4 mm wider than the cable. Below it you see how much of the cross-section of the long hose the cable takes up.
- **Bottom: long hose:** the side in which the cable runs (A).
- **Top: short hose:** the side next to which the cable comes out (B). Both sides have their own values for diameter, left-hand/right-hand thread and pitch, see [Hose adapters](#hose).

In *Fit* there is only the wall thickness. The connector has no swivel ring and no kink guard.

**Printing:** with the cable outlet, in TPU (e.g. 95A), because the outlet has to give so the clamp can press it onto the cable. At least 4 walls, no supports.

**Assembly:** first pull the cable without its plug through the long hose and the outlet, then screw in both hoses. After that, put a hose clamp or cable tie into the groove on the outlet and tighten it until the cable no longer slips, but is not crushed.

> Caution: The cable carries mains voltage. Only use an undamaged, flexible cable and have the plug fitted by someone qualified to do so.

## Adapter onto a port {#port}

*Coupling → port* and *Plug → port* connect osVAC neo to a machine that has a round extraction port. You measure the port with calipers and the app builds the matching adapter.

![Adapter onto a port in the preview](anleitung/en/stutzen-vorschau.webp)

### Sizes and measuring the port

![Measuring the port on the machine](anleitung/en/groessen-stutzen.webp){klein}

1. At the top, choose the size of the **coupling** or **plug**.
2. Choose how the adapter sits on the machine:
   - **Adapter goes over the port:** the adapter is pushed over the outside of the port. Measure the port on the *outside*.
   - **Adapter goes into the opening:** the adapter is pushed into an opening. Measure the opening on the *inside*.
3. Enter the sizes. The drawing shows where to measure:
   - **Ø at front:** diameter at the front edge.
   - **Ø at depth:** diameter where the adapter should end. Many ports are slightly conical. If it is the same thickness all along, enter the same value twice.
   - **Depth:** how far the adapter goes over the port or reaches into the opening. 20 to 30 mm hold well.
4. Only for “into the opening”: with **Outer rim so the adapter doesn't slip in too far** the adapter gets a stop that rests on the edge of the opening. Handy for pipes (e.g. drain pipe) in which the adapter could otherwise disappear completely.

If something doesn't match (e.g. the port is smaller than the connection), a yellow note appears with buttons that fix the problem with one click.

### Fine settings

Under **Fine settings** (rarely needed) you will find:

![Fine settings for the port](anleitung/en/stutzen-fein.webp){klein}

- **Play (allowance):** a little clearance so the adapter fits. If it won't go on or in: increase the value. If it is too loose: decrease it, down to 0.
- **Wall thickness:** thickness of the wall on the pipe section. 3 mm is sturdy.
- **Transition length:** length of the sloped section between the connection and the pipe section. Longer is flatter and prints better.
- **3 holes for screws:** with small countersunk screws (Ø4 mm) the adapter is additionally held on the port.
- **Crush ribs:** narrow ribs that compress slightly when pushed on. Helps if the port isn't perfectly round.
- **Slots for a hose clamp:** a clamp on the outside presses the adapter firmly onto the port (only for “over the port”).

The small table below shows how wide the pipe section ends up inside and outside.

> Tip: For machines with a rectangular or unusual outlet, use the [Freeform](#freeform). It also offers a [flange for screwing on](#flange) and [custom contours](#contour).

## Freeform {#freeform}

With the freeform you build adapters that don't exist ready-made: rectangular hoods, bends, offset connections, branches, flanges for screwing on or a connection in the exact shape of your machine. The adapter is put together from **blocks**, from **connection A** to **end B**.

![Freeform: elbow 90° in the preview](anleitung/en/freiform-vorschau.webp)

### Templates

![Templates as a starting point](anleitung/en/freiform-vorlagen.webp){klein}

The easiest way is to start with a template and adapt it:

- **Elbow 90°:** coupling, bend, plug.
- **Rectangular hood:** for rectangular outlets.
- **Offset with kink:** curved, with a stop.
- **Straight onto a port:** a simple start for a machine.
- **Flange on a housing:** for screwing onto a machine wall.
- **Y branch 45°:** two outlets on one connection.
- **Blast gate:** a gate between two plugs, printed in two parts.

If you have already changed something, the app asks before a template replaces your layout.

### The layout as a chain

![The layout: connection A, blocks, end B](anleitung/en/freiform-aufbau.webp){klein}

Below the templates, your adapter is shown as a chain of cards. Click a card to open it:

- **A – Connection A:** the osVAC neo connection, coupling (F) or plug (M) with its size.
- **1, 2, 3 … – blocks:** the fittings in between. Use the arrows to move a block closer to A or B, and × to remove it.
- **B – End B:** the other end, either another osVAC neo connection or the [device](#end-b-device).
- **Add block:** buttons for new blocks.

An **exclamation mark** on a card shows a note: red means it won't work like this (the download is blocked), yellow is a warning, blue means an input is still missing.

### The blocks

![A bend, opened](anleitung/en/freiform-bogen.webp){klein}

- **Straight:** a straight section, makes the adapter longer.
- **Bend:** changes direction, e.g. by 90°. Angle, radius and direction can be set.
- **Transition:** changes the shape smoothly, e.g. from round to rectangular. It can also offset, kink and rotate (*Offset, kink, rotate*).
- **Step:** changes the shape over a short distance, e.g. as a stop.
- **Branch:** a second outlet (Y or T) with its own **end C**. Angle, direction and diameter can be set.
- **Blast gate:** a plate for opening and closing. With a blast gate the adapter is printed in two parts and screwed together.

Blocks that change shape have a **Shape at the end**: *Circle*, *Ellipse*, *Slot*, *Rectangle*, *D shape*, *Trapezoid*, *Triangle* or *Custom* ([custom contour](#contour)). The sketch next to the fields shows which size is which.

Under **Wall thickness** (at the bottom of the layout) you set the wall thickness of all blocks; the default usually fits.

### End B at a device {#end-b-device}

![End B: device with a rectangular opening](anleitung/en/freiform-ende-b.webp){klein}

If end B is a **Device**, you choose how the adapter sits there:

- **Over the port:** the adapter goes over the outside of the machine's connection.
- **Into the opening:** the adapter is pushed into an opening.
- **With flange:** the adapter is [screwed to the machine wall](#flange).

Below that you choose the **shape** of the port or opening (circle, ellipse, slot, rectangle, D shape, trapezoid or [custom](#contour)) and enter the sizes. The sketch shows which letter is which size, e.g. W = width, H = height, R and r = corner radii at the top and bottom. **Depth** is how far the adapter goes over the port.

- **Extras:** crush ribs, holes for screws and a notch (e.g. for a lever or a cable on the machine).
- **Fine settings:** play (allowance) and transition, rarely needed.

![Rectangular hood in the preview](anleitung/en/freiform-haube.webp)

### Flange for screwing on {#flange}

![Flange settings](anleitung/en/freiform-flansch.webp){klein}

With a flange, the adapter is screwed to the housing with a plate. You measure the **opening** in the machine on the inside and set the **rim** (how far the plate projects beyond the opening) and the **thickness** of the plate. The app spreads the holes for M4 countersunk screws automatically. The flange lies on the bed when printing, so no supports are needed.

- **Extras:** a groove for sealing tape so the flange seals tightly.
- **Fine settings:** a custom **hole pattern** (e.g. to match existing holes in the machine) and the length of the transition.

![Flange on a housing in the preview](anleitung/en/freiform-flansch-vorschau.webp)

### Branch and blast gate

![Y branch 45°](anleitung/en/freiform-abzweig.webp)

With a **branch** the adapter gets a third end C, e.g. to connect two machines to one hose.

![Blast gate from the freeform, in two parts](anleitung/en/freiform-schieber.webp)

With a **blast gate** the adapter is split and printed in two parts. You set the clearance of the plate under *Fit*.

### What lies at the bottom when printing?

At the bottom of the layout you choose which end stands on the print bed. The preview shows the part exactly as it will be printed. Ideally the end at the bottom is flat and has a large area.

### Notes and suggestions

![Note with a button to fix it](anleitung/en/freiform-hinweis.webp){klein}

The app checks the layout continuously. If something can't be printed or doesn't fit together, a note appears on the card. In the picture the radius of the bend is too small. Often there are buttons that solve the problem with one click, here *Set radius to 20 mm*.

## Custom contour {#contour}

If your machine has an outlet with an unusual shape, choose **Custom** as the shape in the freeform. There are then three ways to get the contour:

![Three ways to a custom contour](anleitung/en/kontur-auswahl.webp){klein}

- **Load file:** an SVG or DXF file, e.g. from Inkscape, Fusion or FreeCAD. Sizes in mm.
- **Trace on a photo:** a photo of the outlet with a ruler next to it.
- **Draw it yourself:** place points on a millimetre grid, e.g. from caliper readings.

As long as there is no contour yet, the app shows a blue note and doesn't calculate.

### Trace on a photo

1. **Choose photo.** Photograph the outlet as squarely from above as possible and from some distance (zoom), with a ruler next to it in the same plane. Taken at an angle, the contour is distorted.
2. **Set the scale.** Click two marks on the ruler (e.g. 0 and 5 cm) and enter how far apart they are (here 50 mm). The points can still be moved afterwards.

   ![Setting the scale on the ruler](anleitung/en/kontur-foto-massstab.webp)

3. **Click the outline.** Click on every corner around the outlet. The dashed line shows how the outline closes. On the right you see the position of the selected point and can give a corner a radius (*Round corner R*).

   ![Tracing the outline](anleitung/en/kontur-foto-umriss.webp)

4. **Check.** The app shows the measured size. To be safe, check it with calipers: under *Width per calipers* enter the real size, and the contour is scaled up or down to match. If everything is right, click **Apply**.

   ![Checking and applying the contour](anleitung/en/kontur-foto-pruefen.webp)

### Drawing and editing yourself

![Points on the millimetre grid](anleitung/en/kontur-zeichnen.webp)

When drawing yourself, you click the corners onto a millimetre grid, e.g. using sizes from the calipers. It works like this, here as with the photo:

- **Place a point:** click on the area.
- **Move a point:** drag it, or enter X and Y exactly on the right.
- **Insert a point:** double-click on a line.
- **Round areas:** place several points or give a corner a radius (*Round corner R*).
- **Delete point** or **Delete all points:** on the right below the point.
- **View:** drag on an empty area to pan, zoom with the mouse wheel or two fingers, or with the + and − buttons.
- **Undo:** the arrow or Ctrl+Z.

**Edit** reopens a finished contour.

### After applying

![Applied contour in the card](anleitung/en/kontur-fertig.webp){klein}

The contour appears as a sketch with sizes. Above it you see where it comes from, with *Other file …* or *Edit*.

- **Rotate 90°** and **Mirror** align it. The contour applies looking at the port from outside; if the drawing is seen from the other side, *Mirror* helps.
- **W · Width** and **H · Height:** if the size differs from the calipers (e.g. file in inches or an inaccurate photo), enter the real size here. The contour is scaled up or down evenly.
- The **checklist** below shows whether the contour is closed, whether the size fits and what the app has adjusted (e.g. sharp corners slightly rounded).

![Adapter with a custom contour](anleitung/en/kontur-vorschau.webp)

## Nozzle {#nozzle}

A nozzle of your own to plug onto the hose. The nozzle is printed standing, with the connection at the bottom and the tip at the top.

![The wide nozzle in the preview](anleitung/en/duese-breit.webp)

![Nozzle settings](anleitung/en/duese.webp){klein}

### Nozzle type

- **Round tube:** a thin tube, e.g. for drill holes.
- **Crevice nozzle:** narrow with an angled tip, for cracks.
- **Bent crevice nozzle:** like the crevice nozzle, but bent, for corners and gaps.
- **Wide nozzle:** flat and wide, for surfaces.
- **Upholstery nozzle:** wide with a straight edge.
- **Own shape:** takes the nozzle into the [freeform](#freeform), where you can keep building it from blocks. If there is already a custom layout there, the app asks first.

### Connection

Whether the nozzle is connected with a **Plug (M)** or a **Coupling (F)**, and in which size. Usually it is a plug that goes into the suction hose.

### Sizes

- **Length:** overall length of the nozzle.
- **Bend:** the angle by which the nozzle is bent (0° = straight).
- **Opening width** and **Opening height:** size of the opening at the tip.

### Tip

- **Slope:** the angle at which the tip is cut.
- **Wall thickness:** 2 mm is sturdy.
- **Protective rim at the tip:** a thicker rim that protects furniture and doesn't break off as easily. It is fully thick over a height of 5 mm; below that it blends into the wall with a smooth slope. On a straight nozzle and after a bend of up to about 30° it prints without supports this way; with stronger bends the app shows whether supports are needed. On a straight nozzle cut square, the slope is steep and short (just over 1 mm); after a bend and with an angled tip it is flatter and longer (at most as long as the rim is high); the straight section at the tip becomes longer accordingly.
- **Groove for a brush strip:** a groove all round for gluing in a strip brush.

Below the settings it says whether the nozzle can be printed without supports.

## Air bleed valve {#air-bleed}

The air bleed valve goes straight onto the hose. You plug the nozzle or tool in at the top. With the upper swivel ring you set how much air is drawn in from the side: this takes suction away from the nozzle, e.g. for curtains, upholstery or loose items.

![Air bleed valve in the preview](anleitung/en/nebenluft-vorschau.webp)

![Air bleed valve settings](anleitung/en/nebenluft.webp){klein}

- **Top:** coupling (F, default) or plug (M) and the size.
- **Bottom: hose (H):** as for the [hose adapter](#hose). The hose is screwed in and can turn with the lower swivel ring if *Hose can turn* is on (default).
- **Operation:** turn the bleed ring by 60°: from fully open to fully closed, stepless in between. Notches on the top collar show where the windows are.

Under **Fit** you set the **clearance at the bleed ring** (default 0.35 mm) and the **clearance at the swivel ring** for the hose (default 0.3 mm; the print-optimised swivel ring is available here too). The clearance at the bleed ring applies to the inner surface; at the sloped flanks at the top and bottom the gap is 0.15 mm wider (at least 0.45 mm). When printing, the ring starts just over 1 mm above the lower collar and otherwise nowhere hangs flat over a gap. If a ring turns too stiffly after printing, set more clearance.

## Blast gate {#blast-gate}

A blast gate for pipes, in two types:

- **Slide gate:** a plate slides out sideways. It consists of two housing parts and the plate and is screwed together (M3 nuts and screws). Seals very well and leaves the whole pipe free when open, but needs space next to the housing when opening (about 200 mm with a Ø50 pipe).
- **Flap:** a round flap turns 90° in the pipe with a lever, like a ball valve: lever pointing forward means closed, lever along the pipe means open; two engraved padlocks next to the lever mark the positions, and in both the lever clicks into place (a spring tongue in the lever presses a small bump into a dimple on the housing). It needs no space next to the housing when operated, only about a third of the filament and no screws in the housing. It consists of the housing, the flap, the shaft with lever and a retaining clip. When open, the shaft and flap sit across the pipe (at Ø50 about three quarters of the cross-section stays free), and it is not quite as tight as the slide gate. The flap is available from Ø25 pipe; for small pipes the slide gate is better.

![Blast gate in the preview](anleitung/en/schieber-vorschau.webp)

![Blast gate settings](anleitung/en/schieber.webp){klein}

![Flap in the preview](anleitung/en/klappe-vorschau.webp)

- **Type:** *Slide gate* or *Flap*.
- **Pipe (outside):** outer diameter of the pipe that is pushed in on both sides.
- **Sleeve depth:** how far the pipe goes into the gate on each side. 20 mm hold well.
- **Mounting:** *None* (hangs on the pipe only), *Wall plate* (four screw holes, holds most firmly), *Keyholes* (to hang on two screws) or *Wall bracket* (a separate part for the pipe next to it). With the flap, the screw holes lie further out than the lever and clip, so you can reach the screws from the front even with the flap fitted.
- **Wall to pipe axis:** distance from the wall to the centre of the pipe, e.g. to clear a skirting board.

The assembly instructions are in the [Download](#download) step under *Printing notes*.

> Tip: You build a blast gate directly between two osVAC neo connections in the [freeform](#freeform) with the *Blast gate* template.

## Swivel release tool {#release-tool}

If the swivel ring of a [hose adapter](#hose) is stuck after printing, this tool helps: it holds the coupling or plug so that you can turn the hose part firmly.

![Swivel release tool in the preview](anleitung/en/loesehilfe-vorschau.webp)

![Release tool settings](anleitung/en/loesehilfe.webp){klein}

- **For couplings (FxxHyy):** a block with a spigot that the coupling is pushed onto.
- **For plugs (MxxHyy):** a block with a bore that the plug is pushed into.
- Below that you choose the sizes. The blocks are labelled as in the original: the holder for couplings is itself a plug and carries “M”, the one for plugs carries “F”.

How it works: push the adapter on, hold the block (e.g. in a vice) and turn the hose part until the ring runs freely.

## Closing cap {#cap}

Closes an unused coupling or plug, for example the unused leg of a branch, the hose end during transport or the vacuum side, so that no dust falls out.

![Closing cap in the preview](anleitung/en/kappe-vorschau.webp)

![Closing cap settings](anleitung/en/kappe.webp){klein}

- **Stopper for a coupling (F):** a closed plug; it goes into the coupling like a plug and is turned.
- **Cap for a plug (M):** a closed coupling; it goes onto the plug like a coupling and is turned.
- **Eye for a cord:** flat eye at the base for a cord or cable tie up to 5 mm, so the cap doesn't get lost.

Both stand on their base when printed and need no supports. Like every coupling, the cap has the groove for the lip seal; with the seal it closes airtight.

## Drill dust catcher {#drill-dust}

Catches the dust right at the hole when drilling into a wall or ceiling. The foot lies flat against the wall and the bit goes through the hole in the foot. The vacuum holds the catcher in place and draws air in through the gap around the bit, along under the foot and through the angled neck into the hose.

![Drill dust catcher in the preview](anleitung/en/bohrstaub-vorschau.webp)

![Settings of the drill dust catcher](anleitung/en/bohrstaub.webp){klein}

- **Connection:** coupling (F) or plug (M), sizes as usual.
- **Hole for the drill bit:** Ø 8–30 mm, default 16. About 4–6 mm larger than the thickest bit you use. If it is much larger, the catcher draws less and holds less firmly.

The neck stands at 35° to the wall and leans away from the drill hole, so the chuck stays clear. The rim of the foot has a groove where you can add a seal if needed, e.g. a Ø4 mm foam rubber cord or a narrow sealing tape. That way it seals even on rough plaster. At the hole the foot is about 15 mm thick including the cord; that much drilling depth is lost.

It is printed with the connection at the bottom on the bed; the plug stands on its print aid. The foot sits on top at an angle, so the sealing face comes out clean and no supports are needed. At F32 it is about 15 cm tall as printed.

## Suction arm {#suction-arm}

A flexible arm made of ball joints, for example for the pillar drill. It stays the way you bend it. A two-part clamp holds it on the column, the hose connects at the back, and a hood or nozzle sits at the front.

![Suction arm in the preview](anleitung/en/ruessel-vorschau.webp)

![Settings of the suction arm](anleitung/en/ruessel.webp){klein}

- **Clamp:** enter the diameter of the column (30–150 mm); the download is locked without it. *More distance* moves the arm further away from the column. Without the clamp ticked you only get the connection, links and front end.
- **Front end:** the *ring hood* and *crescent hood* lie flat on the workpiece. The bit goes through the hole; the crescent hood is open at the front. The *funnel* and *flat nozzle* are for everything else.
- **Hole for the bit:** at least 20 mm larger than the bit and the chuck. With F32 and hole 60 the hood is 14 mm high at the bit. If the chuck fits through the hole, practically no drilling depth is lost.
- **Number of links:** each joint swivels up to 20°. With 10 links at F32, the hole of the hood is calculated to reach about 12 to 34 cm from the centre of the column.
- **Connection:** coupling (F) or plug (M), 20 to 50 mm. The whole arm is as wide inside as the connection.

**Print two links as a test first.** The download step offers the test piece *Ball joint* for this. The bore and the grip are on the outside, so you can tell several attempts apart. You must be able to push the links together by hand, and they must then hold their position. If the arm doesn't hold, increase the grip in *Fit*. If the links hardly go together or are hard to move, decrease it, even below 0. In the test print (PETG, Ø32) the default of 0.05 mm was rather tight.

**What you need for the clamp:** 2 socket head screws M5 × 30, 1 socket head screw M5 × 35, 3 M5 lock nuts (DIN 985), a strip of rubber (1 mm thick, 24 mm wide) and a 4 mm hex key.

1. Put the rubber inside both halves of the clamp. Without rubber it can slip on the smooth column.
2. Press the nuts into the hexagonal pockets, place both halves around the column and tighten the screws alternately.
3. Slide the fork of the connection over the tongue of the clamp and join them with the long screw. The arm can be swung sideways there.
4. Push on the links one after the other, the front end last.

Everything prints without supports. The hoods stand upright on a narrow face and need a brim. For the clamp, 4 walls and 60 % infill make sense.

**In use:** only move the hood and arm while the machine is stopped, and turn the chuck once by hand before switching on. If the hole is too small, the bit can catch the hood. Don't draw hot metal chips into a vacuum containing wood dust; it can catch fire.

## Floor sweep {#floor-sweep}

Stands on the workshop floor against the wall. You sweep the chips in front of it, open the gate with your foot, and the vacuum takes them away. The nozzle is open at the bottom and the floor is its underside, so there is no edge to sweep over. A vertical HT50 pipe (outside Ø50 mm) goes in at the top. It is intended for a workshop vacuum.

![Floor sweep in the preview, upside down as printed](anleitung/en/kehrduese-vorschau.webp)

![Settings of the floor sweep](anleitung/en/kehrduese.webp){klein}

- **Opening width:** 150–300 mm, default 236. Outside, the nozzle is 8 mm wider: 236 mm fits a 256 mm print bed, 200 mm one with 220 mm. Narrower draws more strongly.
- **Grille:** *No grille*, *With grille* or *Grille only* to add it later. The comb stands loosely in two short guides in front of the opening; the guides are always on the nozzle. It holds back pieces of wood lying crosswise. Long, thin pieces can slip through lengthwise, and long shavings can catch on the teeth. To clean it, pull it out upwards.
- **Clearance at the pipe** (in *Fit*): 0.4 mm usually fits. The socket is sealed by the cord, not by a tight clearance.

> Note: The floor sweep has not been test-printed yet. Print only the pipe socket first and try it on the pipe with the sealing cord.

**What you need:** 4 socket head screws M3 × 14 with nuts, 4 countersunk screws Ø4 mm for the wall, about 17 cm of Ø4 mm foam rubber cord and a pipe clamp for the HT50 pipe.

1. Put the sealing cord into the groove of the pipe socket.
2. Push the four nuts into the slots of the nozzle from the side. The rear ones cannot be reached once it is mounted.
3. Insert the gate plate with the treads facing up, put on the pipe socket and tighten crosswise, only so tight that the plate still slides.
4. Stand the nozzle on the floor and screw it to the wall. A skirting board has to be cut out there. The pipe centre is 38.5 mm in front of the wall; the hole spacing is given in the printing notes.
5. Push the pipe in up to the stop and hold it with the clamp.

**Use:** always push the tread that sticks out at the side. Seen from the front, the right one opens towards the left and the left one closes towards the right. Leave about 20 cm on each side for your foot.

It prints without supports. The nozzle stands upside down and needs a brim. Don't draw in hot metal chips or embers; together with wood dust they can catch fire.

## Docks and holders {#holders}

Holders for the wall, to be screwed on with countersunk screws (Ø4 mm), and clips for the cable on the hose. Under *Holder* you choose the type:

![Holder in the preview: dock with two couplings](anleitung/en/halter-vorschau.webp)

![Holder settings](anleitung/en/halter.webp){klein}

- **Dock for plugs:** one to four couplings on a wall plate, closed at the back. You plug in hose ends and nozzles with a plug and twist them as on a machine; then they hang securely. Below that you choose the size; set clearance and wall thickness as usual under [Fit](#fit).
- **Dock for couplings:** the same with plugs, tip at the front. For hose ends and parts with a coupling. With several docks you set the *Space between the docks* if thick hose ends (with swivel ring) or wide nozzles should hang side by side.
- **Nozzle quiver:** one to three tubes open at the top, with a wall plate and side tabs for screwing on. You set the inner Ø and height; about half the height of the longest nozzle is enough. There is a hole in the bottom so dust falls through.
- **Hose hook:** for the coiled hose. You enter the outer diameter of the hose and the number of coils; this gives the length of the rest. A rim at the front holds the hose, the edges of the rest are rounded. With a long rest the arm becomes thicker so that it bends no more under the weight than with the default length.
- **Cable clip:** holds the power cable of the tool on the suction hose so it doesn't dangle. The large ring snaps over the hose; you press the cable into the small ring from the outside. You enter the outer diameter of the hose, the thickness of the cable and the quantity; about one clip every 50 cm of hose. All clips go on one print bed, each as a separate part. If they don't all fit on a 220 × 220 mm bed, the kit tells you how many fit on one bed; then you print the file several times. If a clip is too loose, set *Hose outside* 1 mm smaller; if it is hard to put on, 1 mm larger. Best print one first and try it.

Everything prints without supports: the docks lie on the print bed with the wall plate, the quiver stands on its bottom, the hook lies on its side, the clips lie flat. That way the layers of the hook run along the arm, which makes it strongest at the wall; the rings of the clips bend along the layers when snapped on and don't break. For the hook, set at least 4 walls and 30 % infill. PETG is better than PLA for the clips because it is tougher.

## Magnetic quick coupling Ø100 {#magnet}

For large machines with 100 mm extraction. A **machine adapter** sits on the machine, with the coupling for the hose on it. Both are held together by eight neodymium magnets each; a collar in the middle centres them. To switch, you pull off the coupling and put it on the next machine. This is a system of its own; with the *Machine ↔ coupling/plug* card you can also connect osVAC neo parts to it.

There are two cards in step 1:

- **Machine ↔ hose:** a coupling for a 100 hose (external thread) or a plate for one or two smaller hoses with swivel ring.
- **Machine ↔ coupling/plug:** a plate with one or two osVAC neo connections, optionally with a cap.

Adapter, magnets and port are the same for both cards; every coupling and every plate fits every adapter with the same magnet size.

![Magnetic quick coupling in the preview](anleitung/en/magnet-vorschau.webp)

![Magnetic quick coupling settings](anleitung/en/magnet.webp){klein}

- **Parts:** machine adapter, hose coupling or both. You need one adapter for each machine and one coupling for each hose. Together they need a print bed of about 240 mm; if yours is smaller, print them one after the other.
- **Magnets:** disc magnets 10 × 3, 12 × 5 or 15 × 3 mm (Ø × height). Larger ones hold more firmly. Always print the adapter and coupling with the same size.
- **Port outer Ø** and **Depth:** outer diameter of the port on the machine and how far it goes into the adapter, up to the inner stop.
- **Hose inner Ø**, **Pitch** and **left-hand or right-hand thread:** to match the wire spiral of your hose. Measure the pitch over five coils and divide by five.

Under *Fit* you set the clearance at the port and at the centring collar.

### Smaller hoses with swivel ring {#magnet-hose}

For *Machine ↔ hose*, set *Hose* to **Smaller, with swivel ring**. Instead of the Ø100 coupling you get a **hose plate**: a flat plate with the magnets, with one or two cups carrying the osVAC neo hose thread. Each cup turns on a swivel ring, so the hose doesn't twist while you work.

![Hose plate with two hoses in the preview](anleitung/en/magnet-schlauch-vorschau.webp)

![Settings for two hoses](anleitung/en/magnet-schlauch.webp){klein}

- **One hose** or **Two hoses**, each with its own inner diameter (15 to 60 mm). Each hose has its own [thread table](#hose) as for the hose adapters.
- **Left-hand or right-hand thread** is chosen for each hose separately. Each cup carries “osVAC neo” and its diameter at the front and the licence at the back.
- Two hoses only work if at least 8 mm of space remains between the cups and both fit on the plate (e.g. 32 + 32, 32 + 36, 25 + 40). Otherwise the app reports an error and you choose a smaller diameter.
- Under *Fit* there is also the **clearance at the swivel ring** (print-optimised swivel ring as for the hose adapters).

You print plate, swivel ring and cup in one piece, with the contact face on the print bed. After printing, hold the cup and turn the plate firmly against it once until it runs freely.

### Machine ↔ coupling/plug {#magnet-osvac}

A flat **port plate** with one or two osVAC neo connections. For each connection you choose **Coupling (F)** or **Plug (M)** and the diameter; the two connections may differ. The connections are fixed to the plate, without swivel ring: the hoses turn in their own osVAC neo hose adapters.

![Port plate with coupling, plug and cap in the preview](anleitung/en/magnet-anschluss-vorschau.webp)

![Settings for two connections](anleitung/en/magnet-anschluss.webp){klein}

- Two connections need room between the attached parts so you can grip and turn them: 15 mm, with two plugs 12 mm between the attached couplings. Possible are e.g. 32 + 32, F32 + F36, 25 + 40 or 2 × M36; the app blocks combinations that are too large.
- **Add a cap:** for a coupling there is a stopper (a closed plug), for a plug a cap (a closed coupling). It lies next to it as a separate part and closes a connection that has no hose attached at the moment – otherwise it draws in leakage air. With **Eye for a cord on the cap** it gets a flat eye for a cord or cable tie up to 5 mm, pointing outwards.
- Under *Fit* you set the **clearance between plug and coupling**, as for the other osVAC neo parts.

The adapter is tightened with a screw clamp: a socket head cap screw M5 × 25 (ISO 4762) and a self-locking nut M5 (DIN 985). The nut sits in a hex pocket so it can't turn.

### Printing in the magnets {#magnets}

The magnets lie in closed pockets under the contact face. While printing you stop at the right layer, insert the magnets and continue printing; three layers above close the pockets.

1. In the slicer, insert a pause at the height given in the [Download](#download) step under *Printing notes* (Bambu Studio: move the layer preview slider to this height, right-click the plus, *Add pause*). Print with 0.2 mm layer height.
2. During the pause, press the magnets into the pockets down to the bottom. Nothing may stick out.
3. **Polarity:** insert all magnets of a part the same way round, on the adapter with one side up, on the Ø100 coupling with the other. Hose plate and port plate lie with the contact face on the print bed, so their magnets go in like those of the adapter. Then all couplings, plates and adapters attract each other.
4. Continue printing.

## The Fit step {#fit}

Under *Fit* you set how tightly the parts sit. Which controls there are depends on the adapter:

- **Clearance between plug and coupling** – on all osVAC neo connections, default 0.2 mm.
- **Clearance at the swivel ring** – on [hose adapters](#hose).
- **Wall thickness** – 7 or 9 mm on the coupling and on the [hose connector](#connector).
- **Clearance at the bleed ring** – on the [air bleed valve](#air-bleed).
- **Clearance at the pipe** and **Clearance of the plate** – on the [blast gate](#blast-gate).
- **Extras: Print aid under the plug** – the plug stands on a small aid while printing that is broken off afterwards (recommended).

The defaults usually fit. Only change them if a test print doesn't sit well. **Reset fit to default** restores the values.

## Download {#download}

![The “Download” step](anleitung/en/download.webp){klein}

- **Material:** roughly how much filament the print needs. It is calculated as in the slicer with 0.2 mm layer height, 3 walls and 15 % infill.
- **Save to:** the folder for the files. *Choose folder …* picks a different one.
- **3MF:** recommended for Bambu Studio, PrusaSlicer, Orca and Cura. The parts already lie correctly on the print bed.
- **STL:** works with any slicer.
- **STEP:** the exact CAD model, for further design work.
- **Printing notes:** what you need to bear in mind when printing and assembling. Read them before the first print.
- **Seal in the coupling:** sizes of the groove at the bottom of the coupling (bore, largest diameter, outer rounding, height, distance of the plug tip from the bottom), with a sketch. With these you can buy a matching seal without cutting a coupling open. The box also suggests O-rings with 3.5 mm cord whose outside is as large as the largest diameter of the groove or slightly larger (sellers give sometimes the inner, sometimes the outer Ø; best measure the outside). Or you download a **TPU lip seal** there that fits exactly into the groove: its thin lip rests against the plug tip from below. When the plug is turned in, it bends the lip down slightly, so it rests all round and seals. *Lip preload* sets how far the plug bends it down (default 0.5 mm). New TPU is slightly sticky, so the first few times the locking is stiffer. It is printed flat without supports, from TPU 85A–95A; 0.16 mm layer height, a 0.4 mm nozzle, 100 % infill and seam position “Random” have proven themselves. To fit it, squeeze the lip seal slightly oval, push it through the bore at an angle and press it into the groove all round, lip up. The box appears for every adapter with a coupling, not for the docks.

### Test piece for checking the fit {#test-piece}

![The “Test piece for checking the fit” box](anleitung/en/probestueck.webp){klein}

Before you print a whole adapter, you can print just the areas that matter for the fit. The box offers what the chosen adapter has:

- **Coupling:** the lower part of the coupling with bayonet and seal groove, 18 mm high.
- **Plug:** the front part of the plug with the lugs, 16 mm high, tip up. Coupling and plug always come together in the same size so you can twist them into each other.
- **Swivel ring:** both rings as in the adapter, with a base at the bottom and a collar to grip at the top. The design chosen under [Fit](#fit) applies, print-optimised or as in the original.
- **Pipe section at the port:** the pipe section of a [port adapter](#port) without connection, for trying it on the machine.
- **Freeform device connection:** sleeve or spigot at the device with chamfer, crush ribs and stop collar, without fittings. The side towards the adapter lies on the print bed.

Next to each piece it says roughly how much material it needs. Tick the boxes, then *Download test piece*. All selected pieces go side by side into one file. The clearance is written on the coupling, plug and swivel ring, the sizes on the pipe section; that way several attempts can be told apart. The freeform device connection is not labelled. If something doesn't fit, change the clearance under [Fit](#fit) and try again.

> Note: In the test piece the plug stands tip up. For *Plug only* and *Plug ↔ coupling* it is printed tip down on a print aid; there the fit can turn out slightly different.

### Several adapters on one print bed {#print-bed}

![Two adapters on one print bed](anleitung/en/druckbett.webp){klein}

Handy for testing: click **Add current adapter**, change something (e.g. the clearance) and add it again. All adapters go side by side into one file. The list shows the filament per adapter and in total.

## Printing {#printing}

- **Material:** PETG is ideal. It is tough and copes with heat better than PLA. Print the [hose connector](#connector) with cable outlet in TPU.
- **Layer height:** 0.2 mm. For the blast gate this matters because the sealing lips are designed exactly for it.
- **Don't rotate:** the files already lie the right way round, exactly as in the preview.
- **Supports:** the printing notes tell you whether supports are needed. If so: turn on “supports on build plate only” in the slicer.
- **Print aid:** break it off with pliers after printing.
- **Walls:** at least 3 walls for nozzles and heavily loaded parts.

> Note: For parts with a swivel ring, Bambu Studio reports “floating regions” or “floating cantilever”. That is intended: the ring is printed in place with a gap above the part below. You can confirm the message.

## Frequently asked questions {#faq}

### The plug doesn't fit or wobbles.

Change the clearance under [Fit](#fit): too tight → larger, wobbles → smaller. Then print again. It is quicker with a [test piece](#test-piece); with the [print bed](#print-bed) you can try several values at once.

### The swivel ring doesn't turn.

Turn it firmly, e.g. with the [swivel release tool](#release-tool). In the original shape the ring often sticks with PETG, even with more clearance; for the next print, better choose *Print-optimised* under [Fit](#fit). If the print-optimised swivel ring also jams, increase the clearance slightly.

### The download is blocked.

There is a red note somewhere. Open the card with the red exclamation mark and fix the note, often with a click on the suggested button. With a [custom contour](#contour) the contour may still be missing (blue note).

### The preview is pale.

The app is recalculating or there is an error. The bottom of the preview says what is going on.

### Where are my files?

In the folder shown in the [Download](#download) step under *Save to*. The default is the downloads folder.

### How do I start over?

In the *Connection* step, click **Start over** at the very bottom. You reset individual areas with *Reset … to default*.

## Appearance and language {#appearance}

![The app in dark mode](anleitung/en/dunkel.webp)

The round button on the far right of the header (moon or sun) switches between light and dark mode. The app always starts in light mode and remembers your choice.

Next to it, a flag shows the language of the app. On first start it follows the language of your system or browser: German if it is set to German, otherwise English. One click on the flag switches; the app remembers this too. In English the app is called *osVAC neo Kit*, and the file names and the information in the files are in English as well. This manual is also available in German: click the flag at the top right.

## New version {#update}

The version you are using is shown at the top next to the logo.

Shortly after starting, the app asks GitHub whether a newer version is available. If so, a note with the new version number appears below the header:

- **Download update** opens the release page in your browser. Download the new version there and install it as you did the first time. Your entries are kept.
- **Later** hides the note until the next start.
- **Skip this version** stops reporting this version. If an even newer one comes out, the note appears again.

The app does not download anything and sends no data about your adapters. It only fetches the public information about the latest version; as with any website, GitHub sees your IP address. Without an internet connection, no note appears.

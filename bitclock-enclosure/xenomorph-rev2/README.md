# Xenomorph • BitClock rev2 trial fit

Print back.stl first. Test all four catches with the empty mantle before inserting the board. Push the leaf tips inward through the side notches to release. Stop if a leaf starts whitening.

For the electronics use the revised mantle. With the port facing you and the antenna at upper right, the large notch in the back goes over the ESP module. The antenna should float freely in the corresponding recess. Insert the disconnected PCB screen first, check the flex and components, then close evenly over the latches. Check plug alignment before powering up. Do not force the PCB or load the glass.

The rear opening and shell relief reserve 24.25 mm across and reach 10.5 mm above the nominal board top at y=24. Photo-based clearance includes the metal shield. The USB opening remains 12.2 × 6.3 mm. Physical dimensions and fit need confirming on your board.

Print at 100% as oriented, PLA, U1 0.4 mm, 0.20 mm layers, 3 walls, 4 top/bottom layers, 12% infill, supports off. Flat outside of back down, clips up. Front display bezel down, feet up. Keep the clip slots free of brim.

## Regenerate and check

From this directory install numpy, trimesh and manifold3d in a Python virtual environment. Run `python build.py` to generate the STL files and a local assembly preview. Run `python verify.py` to check closed volumes, print orientation and layer extensions. The print files are in [Print](Print/). Verify clearances before assembly. Sensor airflow and Wi-Fi performance still need physical testing.

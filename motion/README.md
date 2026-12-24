# Multiverse 039 motion library

The motion data came from the [CMU Graphics Lab Motion Capture Database](https://mocap.cs.cmu.edu/). The collection was supported by NSF Grant #0196217. Bruce Hahne converted the data to BVH. The [BVH archive](https://github.com/una-dinosauria/cmu-mocap/tree/master/data) provides the source recordings. CMU allows use in products and prohibits direct resale of the data, including converted forms.

| In-game motion | CMU take | Source frames, zero-based inclusive |
| --- | --- | --- |
| Walk | 02_01 | 134–265 |
| Run | 02_03 | 49–140 |
| Sprint | 09_01 | 34–123 |
| Jump | 16_05 | 73–245 |
| Strike | 02_05 | 480–579 |
| Overhead reach | 02_06 | 209–341 |
| Playground swing | 01_03 | 1800–2022 |
| Ladder climb | 13_33 | 160–525 |
| Weapon swing | 02_07 | 72–195 |

The local clips contain joint angles derived from the 120 Hz BVH recordings. Samples are spaced three source frames apart, with an additional endpoint where needed. The loop seams blend over ten source frames. Translation and facing are controlled by the game. The player aligns footfalls when changing speed and maps vertical velocity to the captured jump.

Each row in clips.js uses milliradians. The first five channels are chest pitch, yaw and roll followed by head pitch and roll. Each side, left first, has seven channels covering shoulder pitch and spread, elbow bend, hip pitch and spread, knee bend and ankle pitch. Layer masks apply to the torso, left arm, left leg, right arm and right leg, in that order.

Superpowers use blended athletic performances. The web swing uses a playground swing, the repulsors and spell casts use reaching and striking, the smash combines a forward jump with a downward weapon swing, and the hammer uses the weapon swing and overhead reach. Vesper combines sprint and strike. Aim, flight, weapon travel and effects stay under live game control.

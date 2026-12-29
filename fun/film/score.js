/* Шутки и музыка поверх основных звуков мультика: [секунда, что звучит] */
export const SCORE = {
    strike: [[2.45, s => s.engineRun(1.7)], [3.32, s => s.heart(2)], [5.78, s => s.xylo(96, 72, .5)], [7.8, s => s.birds(.8)]],
    gutter: [[2.12, s => s.birds(.75)], [7.2, s => s.squeak(.7)], [9.0, s => s.tiptoe(.7, 48)], [9.95, s => s.rimshot()]],
    dance: [[10.0, s => s.rimshot()]],
    heist: [[1.6, s => s.heart(4)]],
    bomb: [[.15, s => s.heart(4)], [7.45, s => s.tada()]],
    arrest: [[.1, s => s.tiptoe(.75)], [1.36, s => s.tiptoe(.35)], [9.3, s => s.rimshot()]],
    champion: [[.4, s => s.horn()], [4.5, s => s.birds(.4)], [6.62, s => s.crickets(.4)]],
    neon: [[10.15, s => s.rimshot()]],
    knockout: [[2.4, s => s.squeak(1.1)], [2.7, s => s.squeak(1.3)], [3.1, s => s.squeak(.9)], [6.6, s => s.birds(.6)], [9.35, s => s.birds(1.1)], [9.95, s => s.rimshot()]],
    sword: [[3.98, s => s.scratch()], [5.95, s => s.crickets(.4)], [7.0, s => s.choir(1.2)], [9.95, s => s.tada()]],
    football: [[2.1, s => s.bongos(.7)], [9.4, s => s.birds(.5)], [10.35, s => s.rimshot()]],
    hero: [[3.05, s => s.choir(1.4)], [5.12, s => s.hop(0, 3)], [5.37, s => s.hop(1, 3)], [5.62, s => s.hop(2, 3)], [6.16, s => s.hop(4, 3)], [10.3, s => s.rimshot()]],
    sixseven: [[.2, s => s.snore()], [2.45, s => s.scratch()], [10.1, s => s.rimshot()]],
    funeral: [[6.75, s => s.heart(1)], [9.3, s => s.rimshot()]],
    wasted: [[.5, s => s.birds(.8)], [2.95, s => s.gulp()], [5.12, s => s.xylo(72, 96, .3)], [7.35, s => s.birds(1.1)], [9.1, s => s.sadKazoo()]],
    shades: [[7.25, s => s.scratch()], [7.6, s => s.crickets(1.2)], [7.7, s => s.step(.8)], [8.0, s => s.step(.8)], [8.3, s => s.step(.8)], [9.3, s => s.rimshot()]],
    meteor: [[2.55, s => s.scratch()], [4.25, s => s.heart(1)], [10.05, s => s.rimshot()]],
    ufo: [[.95, s => s.slurp()], [6.75, s => s.splat()], [7.6, s => s.birds(.9)]],
    toilet: [[3.85, s => s.gulp()], [5.32, s => s.clunk()], [5.42, s => s.flush(1)], [9.6, s => s.rimshot()]],
    duel: [[.7, s => s.tiptoe(1.7, 45)], [6.25, s => s.bongos(.5)], [8.56, s => s.birds(.5)], [10.45, s => s.rimshot()]],
    titanic: [[10.5, s => s.rimshot()]]
};

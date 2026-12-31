import java.nio.file.Files;
import java.nio.file.Path;
import java.util.Locale;
import java.util.Random;

/**
 * Project a side-facing train camera onto depth planes. The carriage covers
 * one 2160 m track in 120 seconds. Every band has an integer tile count so
 * that all the distant scenery and every tree return to the same positions.
 *
 * Run with java tools/Journey.java from the repository root.
 */
class Journey {
    static final int SPEED = 18;
    static final int SECONDS = 120;
    static final double FOV_WIDTH = 1.75;
    static final Random rng = new Random(1049);

    public static void main(String[] args) throws Exception {
        StringBuilder out = new StringBuilder("const landscapePeriods = {\n");
        // Repetitions per journey. The apparent wind adds drift to the clouds.
        String[] planes = {"clouds", "ridge", "peaks", "shore", "groves", "verge"};
        int[] repeats = {1, 2, 3, 6, 10, 48};
        for (int i=0; i<planes.length; i++) {
            double duration = (double) SECONDS / repeats[i];
            out.append("  ").append(planes[i]).append(": ").append(duration).append(",\n");
        }
        out.append("};\nconst journey = [\n");
        double[] depths = {124, 57, 22};
        int[] counts = {22, 11, 4};
        int[] periods = {60, 30, 15};
        for (int layer = 0; layer < depths.length; layer++) {
            double depth = depths[layer];
            double width = FOV_WIDTH * depth;
            double travel = SPEED * periods[layer];
            // Start and end 0.4 projected widths outside the visible area.
            double duration = width / SPEED * 1.8;
            for (int tree = 0; tree < counts[layer]; tree++) {
                double offset = (tree + rng.nextDouble() * .75) / counts[layer] * travel;
                double height = (8 + 18 * rng.nextDouble()) / depth;
                if (layer == 2) height *= .81;
                out.append(String.format(Locale.ROOT,
                    "  [%d, %.4f, %.4f, %.4f, %d],%n",
                    layer, height, offset/SPEED, duration, periods[layer]));
            }
        }
        Files.writeString(Path.of("journey.js"), out.append("];\n").toString());
    }
}

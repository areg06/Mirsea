"""Image preparation regressions. Run python -m unittest discover -s web/catalog-import."""
from io import BytesIO
import unittest
from PIL import Image, ImageChops, ImageDraw
from pack import PAPER, SIZE, prepare_image


def encoded(image):
    stream = BytesIO()
    image.save(stream, 'PNG')
    return stream.getvalue()


class ImagePreparationTests(unittest.TestCase):
    def test_white_pearl_cutout_keeps_its_true_silhouette(self):
        source = Image.new('RGBA', (220, 220), (255, 255, 255, 0))
        draw = ImageDraw.Draw(source)
        draw.ellipse((55, 60, 165, 156), fill=(254, 251, 249, 255))
        draw.ellipse((78, 78, 110, 104), fill=(255, 255, 255, 255))
        plate = prepare_image(encoded(source))
        self.assertEqual(plate.size, SIZE)
        self.assertEqual(plate.getpixel((0, 0)), PAPER)
        colors = dict((color, count) for count, color in plate.getcolors(plate.width * plate.height))
        self.assertGreater(colors.get((254, 251, 249), 0), 60_000)
        self.assertGreater(colors.get((255, 255, 255), 0), 6_000)

    def test_opaque_studio_preserves_light_product_tones_and_edge_watermark(self):
        source = Image.new('RGB', (210, 190), 'white')
        draw = ImageDraw.Draw(source)
        draw.ellipse((65, 50, 150, 130), fill=(249, 248, 247))
        draw.rectangle((187, 171, 206, 176), fill=(252, 252, 252))
        plate = prepare_image(encoded(source))
        colors = dict((color, count) for count, color in plate.getcolors(plate.width * plate.height))
        self.assertGreater(colors.get((249, 248, 247), 0), 20_000)
        self.assertGreater(colors.get((252, 252, 252), 0), 180)
        self.assertEqual(plate.getpixel((0, 0)), PAPER)

    def test_worn_composition_is_contained_in_full(self):
        source = Image.new('RGB', (160, 90), (45, 38, 30))
        draw = ImageDraw.Draw(source)
        draw.rectangle((0, 0, 18, 89), fill=(55, 93, 125))
        draw.rectangle((140, 0, 159, 89), fill=(141, 75, 55))
        plate = prepare_image(encoded(source))
        footprint = ImageChops.difference(plate, Image.new('RGB', SIZE, PAPER)).getbbox()
        self.assertEqual(footprint, (26, 221, 574, 529))
        self.assertEqual(plate.getpixel((36, 227)), (55, 93, 125))
        self.assertEqual(plate.getpixel((564, 520)), (141, 75, 55))

    def test_empty_white_or_transparent_sources_are_reported(self):
        for color in ((255, 255, 255, 255), (255, 255, 255, 0)):
            with self.subTest(color=color), self.assertRaisesRegex(ValueError, 'uniform|transparent'):
                prepare_image(encoded(Image.new('RGBA', (100, 100), color)))


if __name__ == '__main__':
    unittest.main()

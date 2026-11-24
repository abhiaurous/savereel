"""
Generate all brand raster assets (favicon.ico, apple-touch-icon.png, android-chrome icons, and og-image.png)
for SaveReel.pro using Pillow with supersampling and Lanczos antialiasing.
"""
import os
from PIL import Image, ImageDraw, ImageFont

BRAND_DIR = r"C:\Users\LLED\.gemini\antigravity\scratch\mediasaver\frontend\public\brand"
PUBLIC_DIR = r"C:\Users\LLED\.gemini\antigravity\scratch\mediasaver\frontend\public"

os.makedirs(BRAND_DIR, exist_ok=True)

def render_icon(target_size: int, bg_color=(79, 70, 229, 255), fg_color=(255, 255, 255, 255)) -> Image.Image:
    # Supersample 4x for pristine edge quality
    scale = 4
    s = target_size * scale
    img = Image.new("RGBA", (s, s), (0, 0, 0, 0))
    draw = ImageDraw.Draw(img)

    # Rounded rectangle container
    radius = int(s * 0.25)
    draw.rounded_rectangle([(0, 0), (s - 1, s - 1)], radius=radius, fill=bg_color)

    # Geometry relative coords
    # Play Triangle
    tri_points = [
        (int(s * 0.385), int(s * 0.235)),
        (int(s * 0.615), int(s * 0.360)),
        (int(s * 0.385), int(s * 0.485)),
    ]
    draw.polygon(tri_points, fill=fg_color)

    # Downward Arrow shaft
    line_w = max(int(s * 0.065), 2 * scale)
    shaft_top = int(s * 0.535)
    shaft_bottom = int(s * 0.740)
    center_x = int(s * 0.500)
    draw.line([(center_x, shaft_top), (center_x, shaft_bottom)], fill=fg_color, width=line_w)

    # Arrowhead Chevron
    left_x = int(s * 0.375)
    right_x = int(s * 0.625)
    head_top_y = int(s * 0.635)
    head_tip_y = int(s * 0.760)

    # Draw rounded cap lines for chevron
    draw.line([(left_x, head_top_y), (center_x, head_tip_y)], fill=fg_color, width=line_w)
    draw.line([(center_x, head_tip_y), (right_x, head_top_y)], fill=fg_color, width=line_w)

    # Downsample
    return img.resize((target_size, target_size), Image.Resampling.LANCZOS)

def generate_icons():
    # 512x512
    icon_512 = render_icon(512)
    icon_512.save(os.path.join(BRAND_DIR, "android-chrome-512x512.png"))

    # 192x192
    icon_192 = render_icon(192)
    icon_192.save(os.path.join(BRAND_DIR, "android-chrome-192x192.png"))

    # 180x180 (Apple touch icon)
    icon_180 = render_icon(180)
    icon_180.save(os.path.join(BRAND_DIR, "apple-touch-icon.png"))
    icon_180.save(os.path.join(PUBLIC_DIR, "apple-touch-icon.png"))

    # Favicon multi-size ICO
    ico_16 = render_icon(16)
    ico_32 = render_icon(32)
    ico_48 = render_icon(48)
    ico_16.save(
        os.path.join(BRAND_DIR, "favicon.ico"),
        format="ICO",
        sizes=[(16, 16), (32, 32), (48, 48)],
        append_images=[ico_32, ico_48],
    )
    ico_16.save(
        os.path.join(PUBLIC_DIR, "favicon.ico"),
        format="ICO",
        sizes=[(16, 16), (32, 32), (48, 48)],
        append_images=[ico_32, ico_48],
    )
    print("Standard icons generated.")

def generate_og_image():
    W, H = 1200, 630
    img = Image.new("RGBA", (W, H), (11, 13, 18, 255)) # Dark bg #0B0D12
    draw = ImageDraw.Draw(img)

    # Inner subtle card
    margin_x, margin_y = 60, 50
    draw.rounded_rectangle(
        [(margin_x, margin_y), (W - margin_x, H - margin_y)],
        radius=24,
        fill=(18, 21, 28, 255), # Surface #12151C
        outline=(35, 39, 51, 255), # Border #232733
        width=2
    )

    # Render 120x120 icon
    icon_img = render_icon(120)
    icon_pos = (margin_x + 80, margin_y + 160)
    img.paste(icon_img, icon_pos, icon_img)

    # Load system or default font
    font_large = None
    font_small = None
    font_tags = None
    font_paths = [
        r"C:\Windows\Fonts\segoeui.ttf",
        r"C:\Windows\Fonts\arial.ttf",
    ]
    for p in font_paths:
        if os.path.exists(p):
            try:
                font_large = ImageFont.truetype(p, 68)
                font_small = ImageFont.truetype(p, 30)
                font_tags = ImageFont.truetype(p, 20)
                break
            except Exception:
                pass

    if font_large is None:
        font_large = ImageFont.load_default()
        font_small = ImageFont.load_default()
        font_tags = ImageFont.load_default()

    # Draw Brand Title
    text_x = margin_x + 80 + 150
    text_y = margin_y + 155
    draw.text((text_x, text_y), "SaveReel", fill=(241, 245, 249, 255), font=font_large)
    
    # Measure SaveReel width to position .pro
    bbox = draw.textbbox((text_x, text_y), "SaveReel", font=font_large)
    pro_x = bbox[2] + 4
    draw.text((pro_x, text_y), ".pro", fill=(99, 102, 241, 255), font=font_large)

    # Draw Tagline
    draw.text((text_x, text_y + 80), "Save videos in seconds.", fill=(148, 163, 184, 255), font=font_small)

    # Draw Supported Platforms Badge row at bottom of card
    pills = "YouTube  •  Shorts  •  Instagram Reels  •  TikTok  •  Pinterest  •  Facebook  •  X"
    draw.text((margin_x + 80, margin_y + 310), pills, fill=(99, 102, 241, 255), font=font_tags)

    # Save OG image
    og_brand_path = os.path.join(BRAND_DIR, "og-image.png")
    og_public_path = os.path.join(PUBLIC_DIR, "og-image.png")
    img.save(og_brand_path, "PNG")
    img.save(og_public_path, "PNG")
    print("OG image generated at:", og_brand_path)

if __name__ == "__main__":
    generate_icons()
    generate_og_image()

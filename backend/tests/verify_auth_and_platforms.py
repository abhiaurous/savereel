import os
import sys
import subprocess
import httpx

API_BASE = "http://127.0.0.1:8000"

print("=" * 80)
print("SaveReel.pro Authentication & Multi-Platform Verification")
print("=" * 80)

with httpx.Client(base_url=API_BASE, timeout=60.0) as client:
    # 1. Health check with cookies diagnostic
    print("\n--- 1. Testing GET /api/health ---")
    health_res = client.get("/api/health")
    print(f"Health status code: {health_res.status_code}")
    print(f"Health response JSON: {health_res.json()}")

    # 2. Test Reddit URL rejection
    reddit_url = "https://www.reddit.com/r/videos/comments/xyz123/sample_video/"
    print(f"\n--- 2. Testing Reddit URL Rejection ---")
    print(f"Target URL: {reddit_url}")
    reddit_res = client.post("/api/info", json={"url": reddit_url})
    print(f"Status Code: {reddit_res.status_code}")
    print(f"Response Body: {reddit_res.text}")

    # 3. Test Vimeo URL rejection
    vimeo_url = "https://vimeo.com/76979871"
    print(f"\n--- 3. Testing Vimeo URL Rejection ---")
    print(f"Target URL: {vimeo_url}")
    vimeo_res = client.post("/api/info", json={"url": vimeo_url})
    print(f"Status Code: {vimeo_res.status_code}")
    print(f"Response Body: {vimeo_res.text}")

    # 4. Confirm public platforms still work (YouTube)
    print("\n--- 4. Testing Public YouTube Platform ---")
    yt_url = "https://www.youtube.com/watch?v=jNQXAC9IVRw"
    print(f"Testing public video: {yt_url}")
    yt_info_res = client.post(
        "/api/info",
        json={"url": yt_url}
    )
    print(f"YouTube /api/info Status Code: {yt_info_res.status_code}")
    if yt_info_res.status_code == 200:
        data = yt_info_res.json()
        print(f"Title: {data.get('title')}")
        print(f"Platform: {data.get('platform')}")
        print(f"Available Formats Count: {len(data.get('formats', []))}")
        for fmt in data.get("formats", [])[:3]:
            print(f"  - {fmt.get('label')} ({fmt.get('resolution')}) format_id={fmt.get('format_id')}")
    else:
        print(f"YouTube Info Failed: {yt_info_res.text}")

    # 6. Download test and ffprobe check
    print("\n--- 6. Testing Download & Audio Merge Verification ---")
    download_url = f"/api/download?url={yt_url}&height=240&type=video"
    print(f"Downloading 240p video from: {download_url}")
    
    test_mp4_path = os.path.join(os.path.dirname(__file__), "test_download_output.mp4")
    with client.stream("GET", download_url) as dl_res:
        print(f"Download HTTP Status: {dl_res.status_code}")
        print(f"Content-Disposition: {dl_res.headers.get('content-disposition')}")

        if dl_res.status_code == 200:
            with open(test_mp4_path, "wb") as f:
                for chunk in dl_res.iter_bytes():
                    f.write(chunk)
            
            file_size = os.path.getsize(test_mp4_path)
            print(f"Downloaded file size: {file_size} bytes")

            # Run ffprobe to check streams
            try:
                ffprobe_cmd = [
                    "ffprobe",
                    "-v", "error",
                    "-show_entries", "stream=index,codec_type,codec_name",
                    "-of", "default=noprint_wrappers=1",
                    test_mp4_path
                ]
                result = subprocess.run(ffprobe_cmd, capture_output=True, text=True)
                print("ffprobe stream output:")
                print(result.stdout)
                
                has_video = "codec_type=video" in result.stdout
                has_audio = "codec_type=audio" in result.stdout
                print(f"Video stream present: {has_video}")
                print(f"Audio stream present: {has_audio}")
            except Exception as e:
                print(f"Could not run ffprobe: {e}")
            finally:
                if os.path.isfile(test_mp4_path):
                    os.remove(test_mp4_path)
        else:
            print(f"Download failed: {dl_res.status_code}")

print("\n" + "=" * 80)
print("Verification Script Finished")
print("=" * 80)

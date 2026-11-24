import ipaddress
import socket
import logging
import urllib.parse
from urllib.parse import urlparse, urlsplit, urlunsplit, parse_qsl, urlencode
import httpx
from fastapi import HTTPException
from app.utils.errors import TRACKING_PARAM_NAMES

logger = logging.getLogger("savereel.validator")

BROWSER_USER_AGENT = (
    "Mozilla/5.0 (Windows NT 10.0; Win64; x64) "
    "AppleWebKit/537.36 (KHTML, like Gecko) "
    "Chrome/131.0.0.0 Safari/537.36"
)


def is_ip_blocked(ip: ipaddress.IPv4Address | ipaddress.IPv6Address) -> bool:
    """Check if an IP address belongs to private, loopback, link-local, or reserved ranges."""
    return (
        ip.is_loopback
        or ip.is_private
        or ip.is_link_local
        or ip.is_reserved
        or ip.is_multicast
        or ip.is_unspecified
    )


def check_ssrf(hostname: str) -> None:
    """Verify that a hostname does not resolve to private/local/internal addresses."""
    lower_host = hostname.lower()

    # Block common local domain names directly
    blocked_domains = ("localhost", "127.0.0.1", "0.0.0.0", "::1", "metadata.google.internal")
    if lower_host in blocked_domains or any(
        lower_host.endswith(suffix)
        for suffix in (".localhost", ".local", ".internal", ".arpa", ".invalid", ".onion")
    ):
        raise HTTPException(status_code=400, detail="Access to local or private networks is blocked.")

    # Check if host is direct IP literal
    try:
        ip = ipaddress.ip_address(lower_host)
        if is_ip_blocked(ip):
            raise HTTPException(status_code=400, detail="Access to private or local IP addresses is blocked.")
        return
    except ValueError:
        # Host is a domain name, proceed to DNS resolution
        pass

    try:
        addr_info = socket.getaddrinfo(hostname, None)
    except socket.gaierror:
        raise HTTPException(status_code=400, detail="Failed to resolve hostname. Please check the URL.")
    except Exception as e:
        raise HTTPException(status_code=400, detail=f"Hostname resolution error: {str(e)}")

    for item in addr_info:
        sockaddr = item[4]
        ip_str = sockaddr[0]
        try:
            ip = ipaddress.ip_address(ip_str)
            if is_ip_blocked(ip):
                raise HTTPException(
                    status_code=400,
                    detail="Access to private or local network resources is blocked."
                )
        except ValueError:
            continue


def strip_tracking_params(url: str) -> str:
    """Remove marketing and tracking query parameters from URL."""
    try:
        parts = urlsplit(url)
        if not parts.query:
            return url
        query_items = parse_qsl(parts.query, keep_blank_values=True)
        filtered = [
            (k, v)
            for k, v in query_items
            if k.lower() not in TRACKING_PARAM_NAMES and not k.lower().startswith("utm_")
        ]
        new_query = urlencode(filtered)
        return urlunsplit((parts.scheme, parts.netloc, parts.path, new_query, parts.fragment))
    except Exception:
        return url


def normalize_url(url: str) -> str:
    """
    Normalizes a public media URL by stripping tracking query parameters.
    """
    return strip_tracking_params(url.strip())


def validate_url(url: str) -> str:
    """
    Validate that the URL:
    1. Is non-empty and <= 2048 characters.
    2. Uses HTTP or HTTPS scheme only.
    3. Has a valid host.
    4. Does not resolve to private/local/internal addresses (SSRF mitigation).
    5. Normalizes tracking parameters and resolves share redirects.
    """
    if not url or not isinstance(url, str):
        raise HTTPException(status_code=400, detail="A valid URL is required.")

    url = url.strip()

    if len(url) > 2048:
        raise HTTPException(status_code=400, detail="URL exceeds maximum length of 2048 characters.")

    try:
        parsed = urlparse(url)
    except Exception:
        raise HTTPException(status_code=400, detail="Malformed URL.")

    if parsed.scheme.lower() not in ("http", "https"):
        raise HTTPException(
            status_code=400,
            detail=f"Unsupported URL scheme '{parsed.scheme}'. Only http and https are allowed."
        )

    hostname = parsed.hostname
    if not hostname:
        raise HTTPException(status_code=400, detail="URL must contain a valid host name.")

    # Check for unsupported platforms (Vimeo and Reddit)
    lower_host = hostname.lower()
    unsupported_domains = ("vimeo.com", "vimeocdn.com", "reddit.com", "redd.it", "v.redd.it", "reddit.app.link")
    if any(lower_host == d or lower_host.endswith("." + d) for d in unsupported_domains):
        raise HTTPException(
            status_code=400,
            detail="Vimeo and Reddit are not supported. Supported platforms are: YouTube, YouTube Shorts, Instagram Reels, TikTok, Pinterest, Facebook, and X (Twitter)."
        )

    # Validate initial hostname for SSRF
    check_ssrf(hostname)

    # Normalize tracking parameters & resolve short/share links
    normalized = normalize_url(url)

    # If the URL hostname changed during normalization, re-verify SSRF on new host
    norm_parsed = urlparse(normalized)
    if norm_parsed.hostname and norm_parsed.hostname.lower() != hostname.lower():
        check_ssrf(norm_parsed.hostname)

    return normalized

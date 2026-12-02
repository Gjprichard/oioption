"""
IP 访问控制中间件
"""
import ipaddress
from typing import Iterable, List, Optional

from fastapi import Request, HTTPException, status
from starlette.middleware.base import BaseHTTPMiddleware


def _parse_cidrs(cidrs: Iterable[str]) -> List[ipaddress._BaseNetwork]:
    """将字符串列表转换为 ip_network 对象列表，忽略无效项。"""
    networks: List[ipaddress._BaseNetwork] = []
    for cidr in cidrs or []:
        try:
            networks.append(ipaddress.ip_network(cidr.strip(), strict=False))
        except Exception:
            # 忽略格式错误的网段，避免因配置问题阻断服务
            continue
    return networks


def _ip_in_ranges(ip_str: Optional[str], ranges: Iterable[str]) -> bool:
    try:
        ip = ipaddress.ip_address(ip_str) if ip_str else None
    except Exception:
        return False

    if ip is None:
        return False

    return any(ip in net for net in _parse_cidrs(ranges))


def client_ip_from_request(
    request: Request,
    *,
    trust_proxy_headers: bool,
    trusted_proxy_ranges: Iterable[str],
) -> str:
    """
    返回客户端 IP。

    只有 TCP 对端地址命中 trusted_proxy_ranges 时才信任 X-Forwarded-For /
    X-Real-IP，避免直连应用端口时伪造代理头绕过限流或 IP 风控。
    """
    peer_ip = request.client.host if request.client else None
    proxy_is_trusted = trust_proxy_headers and _ip_in_ranges(peer_ip, trusted_proxy_ranges)

    if proxy_is_trusted:
        forwarded = request.headers.get("x-forwarded-for")
        if forwarded:
            return forwarded.split(",")[0].strip()

        real_ip = request.headers.get("x-real-ip")
        if real_ip:
            return real_ip.strip()

    return peer_ip or "unknown"


class IPAccessControlMiddleware(BaseHTTPMiddleware):
    """
    简单的 IP 访问控制：
    - blocked_ranges 优先级 > allowed_ranges
    - 如果 allowed_ranges 不为空且客户端 IP 不在范围内则拒绝
    - protected_paths: 仅对指定前缀生效
    """

    def __init__(
        self,
        app,
        allowed_ranges: Iterable[str],
        blocked_ranges: Iterable[str],
        protected_paths: Iterable[str],
        trust_proxy_headers: bool = True,
        trusted_proxy_ranges: Iterable[str] = (),
    ):
        super().__init__(app)
        self.allowed_ranges = _parse_cidrs(allowed_ranges)
        self.blocked_ranges = _parse_cidrs(blocked_ranges)
        self.protected_paths = list(protected_paths or [])
        self.trust_proxy_headers = trust_proxy_headers
        self.trusted_proxy_ranges = list(trusted_proxy_ranges or [])

    async def dispatch(self, request: Request, call_next):
        path = request.url.path
        if not any(path.startswith(p) for p in self.protected_paths):
            return await call_next(request)

        client_ip = self._get_client_ip(request)
        if client_ip is None:
            raise HTTPException(
                status_code=status.HTTP_403_FORBIDDEN,
                detail="无法识别客户端 IP",
            )

        # block list 优先
        if any(client_ip in net for net in self.blocked_ranges):
            raise HTTPException(
                status_code=status.HTTP_403_FORBIDDEN,
                detail="IP 被封禁",
            )

        # allow list 生效：当 allow 不为空时需要命中
        if self.allowed_ranges and not any(client_ip in net for net in self.allowed_ranges):
            raise HTTPException(
                status_code=status.HTTP_403_FORBIDDEN,
                detail="IP 未被授权访问",
            )

        return await call_next(request)

    def _get_client_ip(self, request: Request):
        """
        获取客户端 IP，优先使用代理头（如启用）。
        """
        ip_str = client_ip_from_request(
            request,
            trust_proxy_headers=self.trust_proxy_headers,
            trusted_proxy_ranges=self.trusted_proxy_ranges,
        )

        try:
            return ipaddress.ip_address(ip_str) if ip_str else None
        except Exception:
            return None

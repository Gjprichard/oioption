"""
登录安全防护 - 暴力破解防护
使用内存缓存记录失败次数，支持按IP和邮箱双重限制
"""
import time
from collections import defaultdict
from dataclasses import dataclass, field
from typing import Dict, Optional, Tuple
from threading import Lock


@dataclass
class LoginAttempt:
    """登录尝试记录"""
    count: int = 0
    first_attempt: float = 0.0
    locked_until: float = 0.0


class LoginRateLimiter:
    """
    登录速率限制器
    
    功能:
    - 按IP地址限制: 同一IP在时间窗口内最多尝试 max_attempts 次
    - 按邮箱限制: 同一邮箱在时间窗口内最多尝试 max_attempts 次
    - 达到限制后锁定 lockout_seconds 秒
    - 登录成功后清除记录
    """
    
    def __init__(
        self,
        max_attempts: int = 5,
        window_seconds: int = 300,      # 5分钟窗口
        lockout_seconds: int = 900,     # 锁定15分钟
        cleanup_interval: int = 3600    # 1小时清理一次
    ):
        self.max_attempts = max_attempts
        self.window_seconds = window_seconds
        self.lockout_seconds = lockout_seconds
        self.cleanup_interval = cleanup_interval
        
        self._ip_attempts: Dict[str, LoginAttempt] = defaultdict(LoginAttempt)
        self._email_attempts: Dict[str, LoginAttempt] = defaultdict(LoginAttempt)
        self._lock = Lock()
        self._last_cleanup = time.time()
    
    def _cleanup_old_records(self) -> None:
        """清理过期记录"""
        now = time.time()
        if now - self._last_cleanup < self.cleanup_interval:
            return
        
        cutoff = now - self.window_seconds - self.lockout_seconds
        
        # 清理IP记录
        expired_ips = [
            ip for ip, attempt in self._ip_attempts.items()
            if attempt.first_attempt < cutoff and attempt.locked_until < now
        ]
        for ip in expired_ips:
            del self._ip_attempts[ip]
        
        # 清理邮箱记录
        expired_emails = [
            email for email, attempt in self._email_attempts.items()
            if attempt.first_attempt < cutoff and attempt.locked_until < now
        ]
        for email in expired_emails:
            del self._email_attempts[email]
        
        self._last_cleanup = now
    
    def check_rate_limit(self, ip: str, email: str) -> Tuple[bool, Optional[str], Optional[int]]:
        """
        检查是否超过速率限制
        
        Returns:
            (allowed, error_message, retry_after_seconds)
        """
        now = time.time()
        
        with self._lock:
            self._cleanup_old_records()
            
            # 检查IP锁定
            ip_attempt = self._ip_attempts[ip]
            if ip_attempt.locked_until > now:
                retry_after = int(ip_attempt.locked_until - now)
                return False, f"IP已被临时锁定，请在 {retry_after} 秒后重试", retry_after
            
            # 检查邮箱锁定
            email_lower = email.lower()
            email_attempt = self._email_attempts[email_lower]
            if email_attempt.locked_until > now:
                retry_after = int(email_attempt.locked_until - now)
                return False, f"账户已被临时锁定，请在 {retry_after} 秒后重试", retry_after
            
            return True, None, None
    
    def record_failure(self, ip: str, email: str) -> Tuple[int, bool]:
        """
        记录登录失败
        
        Returns:
            (remaining_attempts, is_now_locked)
        """
        now = time.time()
        
        with self._lock:
            # 记录IP失败
            ip_attempt = self._ip_attempts[ip]
            if ip_attempt.first_attempt == 0 or now - ip_attempt.first_attempt > self.window_seconds:
                ip_attempt.count = 1
                ip_attempt.first_attempt = now
            else:
                ip_attempt.count += 1
            
            # 记录邮箱失败
            email_lower = email.lower()
            email_attempt = self._email_attempts[email_lower]
            if email_attempt.first_attempt == 0 or now - email_attempt.first_attempt > self.window_seconds:
                email_attempt.count = 1
                email_attempt.first_attempt = now
            else:
                email_attempt.count += 1
            
            # 检查是否需要锁定
            max_count = max(ip_attempt.count, email_attempt.count)
            remaining = max(0, self.max_attempts - max_count)
            is_locked = False
            
            if ip_attempt.count >= self.max_attempts:
                ip_attempt.locked_until = now + self.lockout_seconds
                is_locked = True
            
            if email_attempt.count >= self.max_attempts:
                email_attempt.locked_until = now + self.lockout_seconds
                is_locked = True
            
            return remaining, is_locked
    
    def record_success(self, ip: str, email: str) -> None:
        """登录成功后清除失败记录"""
        with self._lock:
            if ip in self._ip_attempts:
                del self._ip_attempts[ip]
            
            email_lower = email.lower()
            if email_lower in self._email_attempts:
                del self._email_attempts[email_lower]
    
    def get_remaining_attempts(self, ip: str, email: str) -> int:
        """获取剩余尝试次数"""
        with self._lock:
            ip_count = self._ip_attempts[ip].count
            email_count = self._email_attempts[email.lower()].count
            max_count = max(ip_count, email_count)
            return max(0, self.max_attempts - max_count)


# 全局登录限制器实例
login_limiter = LoginRateLimiter(
    max_attempts=5,       # 5次失败
    window_seconds=300,   # 5分钟窗口
    lockout_seconds=900   # 锁定15分钟
)

"""
API密钥加密/解密工具

使用Fernet对称加密保护用户的API密钥。
新版本密钥派生自 landing 专用凭证主密钥。
解密时兼容历史上基于 JWT_SECRET_KEY 的旧数据。
"""
import base64
import os
from typing import Optional, Tuple

from cryptography.fernet import Fernet, InvalidToken
from cryptography.hazmat.primitives import hashes
from cryptography.hazmat.primitives.kdf.pbkdf2 import PBKDF2HMAC

from app.config import settings


class APIKeyEncryption:
    """
    API密钥加密器
    
    使用Fernet对称加密，密钥派生自系统密钥+用户ID。
    这确保：
    1. 每个用户的加密密钥不同
    2. 即使数据库泄露，没有系统密钥也无法解密
    3. 密钥轮换时可以重新加密
    """
    
    def __init__(self, user_id: int):
        """
        初始化加密器
        
        Args:
            user_id: 用户ID，用于派生用户专属加密密钥
        """
        self.user_id = user_id
        self._fernet = self._create_fernet(settings.LANDING_CONFIG_CREDENTIAL_SECRET)
        self._legacy_fernet = self._create_legacy_fernet()

    def _derive_fernet(self, secret: str, salt: bytes) -> Fernet:
        kdf = PBKDF2HMAC(
            algorithm=hashes.SHA256(),
            length=32,
            salt=salt,
            iterations=100_000,
        )
        key = base64.urlsafe_b64encode(
            kdf.derive(secret.encode())
        )
        return Fernet(key)

    def _create_fernet(self, secret: str) -> Fernet:
        """创建当前版本的用户专属密钥。"""
        salt = f"landing-api-credentials:user:{self.user_id}".encode()
        return self._derive_fernet(secret, salt)

    def _create_legacy_fernet(self) -> Fernet:
        """兼容历史版本：基于 JWT_SECRET_KEY 派生的密钥。"""
        legacy_secret = settings.JWT_SECRET_KEY
        salt = f"{legacy_secret}:user:{self.user_id}".encode()
        return self._derive_fernet(legacy_secret, salt)

    def encrypt(self, plaintext: str) -> bytes:
        """
        加密明文
        
        Args:
            plaintext: 要加密的明文（如API密钥）
            
        Returns:
            加密后的字节串
        """
        if not plaintext:
            return b""
        return self._fernet.encrypt(plaintext.encode())
    
    def decrypt(self, ciphertext: bytes) -> Optional[str]:
        """
        解密密文
        
        Args:
            ciphertext: 加密的字节串
            
        Returns:
            解密后的明文，解密失败返回None
        """
        if not ciphertext:
            return None
        try:
            return self._fernet.decrypt(ciphertext).decode()
        except InvalidToken:
            try:
                return self._legacy_fernet.decrypt(ciphertext).decode()
            except InvalidToken:
                return None
        except Exception:
            return None


def encrypt_api_credentials(
    user_id: int,
    api_key: str,
    api_secret: str,
    api_passphrase: Optional[str] = None
) -> Tuple[bytes, bytes, Optional[bytes]]:
    """
    加密API凭证
    
    Args:
        user_id: 用户ID
        api_key: API Key
        api_secret: API Secret
        api_passphrase: API Passphrase（OKX专用）
        
    Returns:
        (加密后的key, 加密后的secret, 加密后的passphrase)
    """
    encryptor = APIKeyEncryption(user_id)
    
    encrypted_key = encryptor.encrypt(api_key)
    encrypted_secret = encryptor.encrypt(api_secret)
    encrypted_passphrase = encryptor.encrypt(api_passphrase) if api_passphrase else None
    
    return encrypted_key, encrypted_secret, encrypted_passphrase


def decrypt_api_credentials(
    user_id: int,
    encrypted_key: bytes,
    encrypted_secret: bytes,
    encrypted_passphrase: Optional[bytes] = None
) -> Tuple[Optional[str], Optional[str], Optional[str]]:
    """
    解密API凭证
    
    Args:
        user_id: 用户ID
        encrypted_key: 加密的API Key
        encrypted_secret: 加密的API Secret
        encrypted_passphrase: 加密的API Passphrase
        
    Returns:
        (解密后的key, 解密后的secret, 解密后的passphrase)
    """
    encryptor = APIKeyEncryption(user_id)
    
    api_key = encryptor.decrypt(encrypted_key)
    api_secret = encryptor.decrypt(encrypted_secret)
    api_passphrase = encryptor.decrypt(encrypted_passphrase) if encrypted_passphrase else None
    
    return api_key, api_secret, api_passphrase


def mask_api_key(api_key: str) -> str:
    """
    脱敏显示API Key
    
    Args:
        api_key: 原始API Key
        
    Returns:
        脱敏后的字符串，如 "abc1****xyz9"
    """
    if not api_key or len(api_key) < 8:
        return "****"
    return f"{api_key[:4]}****{api_key[-4:]}"


def generate_config_encryption_key() -> str:
    """
    生成配置文件加密密钥
    
    用于加密存储在文件系统中的敏感配置。
    
    Returns:
        Base64编码的32字节密钥
    """
    return base64.urlsafe_b64encode(os.urandom(32)).decode()

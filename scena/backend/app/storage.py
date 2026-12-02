"""ФайловоеХранилище (диаграмма инфраструктуры) поверх S3-совместимого хранилища."""
import uuid

import boto3
from botocore.exceptions import ClientError


class ФайловоеХранилище:
    def __init__(self, endpoint: str, key: str, secret: str, bucket: str):
        self._bucket = bucket
        self._s3 = boto3.client("s3", endpoint_url=endpoint, aws_access_key_id=key,
                               aws_secret_access_key=secret, region_name="us-east-1")
        try:
            self._s3.head_bucket(Bucket=bucket)
        except ClientError:
            self._s3.create_bucket(Bucket=bucket)

    def сохранитьФайл(self, файл: bytes) -> str:
        расположение = uuid.uuid4().hex
        self._s3.put_object(Bucket=self._bucket, Key=расположение, Body=файл)
        return расположение

    def прочитатьФайл(self, расположение: str) -> bytes:
        return self._s3.get_object(Bucket=self._bucket, Key=расположение)["Body"].read()

    def удалитьФайл(self, расположение: str) -> None:
        self._s3.delete_object(Bucket=self._bucket, Key=расположение)

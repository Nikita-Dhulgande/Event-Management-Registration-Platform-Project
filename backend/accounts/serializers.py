from rest_framework import serializers
from django.contrib.auth.password_validation import validate_password
from .models import Organization


class RegisterSerializer(serializers.ModelSerializer):
    password = serializers.CharField(write_only=True, validators=[validate_password])

    class Meta:
        model = Organization
        fields = ['id', 'name', 'email', 'phone', 'description', 'logo', 'password']

    def create(self, validated_data):
        password = validated_data.pop('password')
        org = Organization(**validated_data)
        org.set_password(password)
        org.save()
        return org


class OrganizationSerializer(serializers.ModelSerializer):
    class Meta:
        model = Organization
        fields = ['id', 'name', 'email', 'phone', 'description', 'logo', 'created_at']

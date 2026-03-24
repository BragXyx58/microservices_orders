IF DB_ID('OrderDb') IS NULL
    CREATE DATABASE OrderDb;
GO

IF DB_ID('PaymentDb') IS NULL
    CREATE DATABASE PaymentDb;
GO

IF DB_ID('NotificationDb') IS NULL
    CREATE DATABASE NotificationDb;
GO